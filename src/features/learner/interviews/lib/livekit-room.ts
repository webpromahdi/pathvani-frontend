"use client";

import {
	ConnectionState,
	type LocalAudioTrack,
	type LocalVideoTrack,
	type Participant,
	type RemoteAudioTrack,
	type RemoteParticipant,
	type RemoteVideoTrack,
	Room,
	RoomEvent,
	Track,
} from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveKitJoinInfo } from "@/api/contracts/learner/interview";

export type VideoTransportMode = "idle" | "livekit" | "sandbox";

export interface LiveRemoteMediaState {
	identity: string;
	name: string;
	videoTrack: RemoteVideoTrack | null;
	audioTrack: RemoteAudioTrack | null;
	isAudioMuted: boolean;
	isVideoEnabled: boolean;
}

export interface MediaDeviceOption {
	deviceId: string;
	label: string;
}

export interface UseLiveKitSessionOptions {
	joinInfo: LiveKitJoinInfo | null;
	/** Authoritative role permission from session state (observers stay muted). */
	serverCanPublishAudio: boolean;
}

export interface UseLiveKitSessionResult {
	mode: VideoTransportMode;
	connectionState: ConnectionState | "sandbox_ready" | "idle";
	canPublishAudio: boolean;
	canPublishVideo: boolean;
	micEnabled: boolean;
	cameraEnabled: boolean;
	localVideoTrack: LocalVideoTrack | null;
	localSandboxStream: MediaStream | null;
	remoteMediaByIdentity: Record<string, LiveRemoteMediaState>;
	audioDevices: MediaDeviceOption[];
	videoDevices: MediaDeviceOption[];
	selectedAudioDeviceId: string;
	selectedVideoDeviceId: string;
	mediaError: string | null;
	isTogglingMic: boolean;
	isTogglingCamera: boolean;
	toggleMic: () => Promise<void>;
	toggleCamera: () => Promise<void>;
	switchAudioDevice: (deviceId: string) => Promise<void>;
	switchVideoDevice: (deviceId: string) => Promise<void>;
	refreshDevices: () => Promise<void>;
	disconnect: () => Promise<void>;
}

export function isSandboxVideoUrl(url: string | null | undefined): boolean {
	if (!url) return false;
	return url.trim().toLowerCase().startsWith("sandbox://");
}

function normalizeLiveKitUrl(url: string): string {
	const trimmed = url.trim();
	if (trimmed.startsWith("https://")) {
		return `wss://${trimmed.slice("https://".length)}`;
	}
	if (trimmed.startsWith("http://")) {
		return `ws://${trimmed.slice("http://".length)}`;
	}
	return trimmed;
}

function extractRemoteParticipantState(
	participant: RemoteParticipant,
): LiveRemoteMediaState {
	let videoTrack: RemoteVideoTrack | null = null;
	let audioTrack: RemoteAudioTrack | null = null;
	let isAudioMuted = true;
	let isVideoEnabled = false;

	for (const pub of participant.trackPublications.values()) {
		if (pub.source === Track.Source.Camera || pub.kind === Track.Kind.Video) {
			if (pub.track && pub.track.kind === Track.Kind.Video) {
				videoTrack = pub.track as RemoteVideoTrack;
			}
			isVideoEnabled = Boolean(pub.track && !pub.isMuted);
		}
		if (
			pub.source === Track.Source.Microphone ||
			pub.kind === Track.Kind.Audio
		) {
			if (pub.track && pub.track.kind === Track.Kind.Audio) {
				audioTrack = pub.track as RemoteAudioTrack;
			}
			isAudioMuted = !pub.track || pub.isMuted;
		}
	}

	return {
		identity: participant.identity,
		name: participant.name || participant.identity,
		videoTrack,
		audioTrack,
		isAudioMuted,
		isVideoEnabled,
	};
}

function checkLiveKitAudioPermission(
	participant: Participant,
	fallback: boolean,
): boolean {
	const perms = participant.permissions;
	if (!perms) return fallback;
	if (!perms.canPublish) return false;
	const sources = perms.canPublishSources ?? [];
	if (sources.length === 0) return fallback;
	return sources.some(
		(src) => src === 2 || String(src).toLowerCase().includes("microphone"),
	);
}

/**
 * Manages live unrecorded video/audio via LiveKit SFU (`livekit-client`), with
 * clean support for backend sandbox video mode (`sandbox://livekit.local`).
 *
 * Security & Domain Guarantees:
 * - Microphone and camera are NEVER auto-enabled upon joining.
 * - Observer microphone lock is enforced both by server role and SFU permissions
 *   (`RoomEvent.ParticipantPermissionsChanged` immediately disables mic on revoke).
 * - Zero recording or egress APIs are invoked.
 */
export function useLiveKitSession({
	joinInfo,
	serverCanPublishAudio,
}: UseLiveKitSessionOptions): UseLiveKitSessionResult {
	const isSandbox = isSandboxVideoUrl(joinInfo?.url);
	const mode: VideoTransportMode = !joinInfo
		? "idle"
		: isSandbox
			? "sandbox"
			: "livekit";

	const roomRef = useRef<Room | null>(null);
	const sandboxStreamRef = useRef<MediaStream | null>(null);

	const [connectionState, setConnectionState] = useState<
		ConnectionState | "sandbox_ready" | "idle"
	>("idle");
	const [sfuCanPublishAudio, setSfuCanPublishAudio] = useState<boolean>(
		Boolean(joinInfo?.canPublishAudio),
	);
	const [canPublishVideo, setCanPublishVideo] = useState<boolean>(
		joinInfo?.canPublishVideo ?? true,
	);
	const [micEnabled, setMicEnabled] = useState(false);
	const [cameraEnabled, setCameraEnabled] = useState(false);
	const [localVideoTrack, setLocalVideoTrack] =
		useState<LocalVideoTrack | null>(null);
	const [localSandboxStream, setLocalSandboxStream] =
		useState<MediaStream | null>(null);
	const [remoteMediaByIdentity, setRemoteMediaByIdentity] = useState<
		Record<string, LiveRemoteMediaState>
	>({});
	const [audioDevices, setAudioDevices] = useState<MediaDeviceOption[]>([]);
	const [videoDevices, setVideoDevices] = useState<MediaDeviceOption[]>([]);
	const [selectedAudioDeviceId, setSelectedAudioDeviceId] = useState("");
	const [selectedVideoDeviceId, setSelectedVideoDeviceId] = useState("");
	const [mediaError, setMediaError] = useState<string | null>(null);
	const [isTogglingMic, setIsTogglingMic] = useState(false);
	const [isTogglingCamera, setIsTogglingCamera] = useState(false);

	const canPublishAudio = serverCanPublishAudio && sfuCanPublishAudio;

	const syncAllRemoteParticipants = useCallback((room: Room) => {
		const next: Record<string, LiveRemoteMediaState> = {};
		for (const participant of room.remoteParticipants.values()) {
			next[participant.identity] = extractRemoteParticipantState(participant);
		}
		setRemoteMediaByIdentity(next);
	}, []);

	const refreshDevices = useCallback(async () => {
		if (typeof navigator === "undefined" || !navigator.mediaDevices) {
			return;
		}
		try {
			const [audioInputs, videoInputs] = await Promise.all([
				Room.getLocalDevices("audioinput", false).catch(() => []),
				Room.getLocalDevices("videoinput", false).catch(() => []),
			]);
			setAudioDevices(
				audioInputs
					.filter((d) => d.deviceId)
					.map((d, idx) => ({
						deviceId: d.deviceId,
						label: d.label || `Microphone ${idx + 1}`,
					})),
			);
			setVideoDevices(
				videoInputs
					.filter((d) => d.deviceId)
					.map((d, idx) => ({
						deviceId: d.deviceId,
						label: d.label || `Camera ${idx + 1}`,
					})),
			);
		} catch {
			// Ignore browser enumeration restrictions before user permission grant
		}
	}, []);

	const stopSandboxStream = useCallback(() => {
		const current = sandboxStreamRef.current;
		if (current) {
			for (const track of current.getTracks()) {
				track.stop();
			}
			sandboxStreamRef.current = null;
			setLocalSandboxStream(null);
		}
	}, []);

	// Sync initial permission flags when token or server role updates
	useEffect(() => {
		if (!joinInfo) {
			setSfuCanPublishAudio(false);
			setCanPublishVideo(true);
			return;
		}
		setSfuCanPublishAudio(
			isSandbox ? serverCanPublishAudio : joinInfo.canPublishAudio,
		);
		setCanPublishVideo(joinInfo.canPublishVideo);
	}, [joinInfo, isSandbox, serverCanPublishAudio]);

	// Immediately revoke microphone if server role rotates to observer
	useEffect(() => {
		if (canPublishAudio) return;
		if (!micEnabled) return;
		setMicEnabled(false);

		const room = roomRef.current;
		if (room) {
			void room.localParticipant.setMicrophoneEnabled(false).catch(() => {});
		}
		const stream = sandboxStreamRef.current;
		if (stream) {
			for (const track of stream.getAudioTracks()) {
				track.stop();
				stream.removeTrack(track);
			}
		}
	}, [canPublishAudio, micEnabled]);

	// Connect to LiveKit SFU (or activate clean sandbox video mode)
	useEffect(() => {
		if (!joinInfo) {
			setConnectionState("idle");
			setRemoteMediaByIdentity({});
			setLocalVideoTrack(null);
			setMicEnabled(false);
			setCameraEnabled(false);
			stopSandboxStream();
			return;
		}

		if (isSandboxVideoUrl(joinInfo.url)) {
			setConnectionState("sandbox_ready");
			setMediaError(null);
			void refreshDevices();
			return () => {
				stopSandboxStream();
			};
		}

		let cancelled = false;
		const room = new Room({
			adaptiveStream: true,
			dynacast: true,
		});
		roomRef.current = room;
		setConnectionState(ConnectionState.Connecting);
		setMediaError(null);

		const updateLocalVideoFromRoom = () => {
			const camPub = room.localParticipant.getTrackPublication(
				Track.Source.Camera,
			);
			const track =
				camPub?.track && camPub.track.kind === Track.Kind.Video
					? (camPub.track as LocalVideoTrack)
					: null;
			setLocalVideoTrack(camPub?.isMuted ? null : track);
			setCameraEnabled(Boolean(track && !camPub?.isMuted));

			const micPub = room.localParticipant.getTrackPublication(
				Track.Source.Microphone,
			);
			const audioTrack =
				micPub?.track && micPub.track.kind === Track.Kind.Audio
					? (micPub.track as LocalAudioTrack)
					: null;
			setMicEnabled(Boolean(audioTrack && !micPub?.isMuted));
		};

		room.on(RoomEvent.ConnectionStateChanged, (state) => {
			if (!cancelled) setConnectionState(state);
		});
		room.on(RoomEvent.ParticipantConnected, () => {
			if (!cancelled) syncAllRemoteParticipants(room);
		});
		room.on(RoomEvent.ParticipantDisconnected, () => {
			if (!cancelled) syncAllRemoteParticipants(room);
		});
		room.on(RoomEvent.TrackSubscribed, () => {
			if (!cancelled) syncAllRemoteParticipants(room);
		});
		room.on(RoomEvent.TrackUnsubscribed, () => {
			if (!cancelled) syncAllRemoteParticipants(room);
		});
		room.on(RoomEvent.TrackMuted, () => {
			if (!cancelled) {
				syncAllRemoteParticipants(room);
				updateLocalVideoFromRoom();
			}
		});
		room.on(RoomEvent.TrackUnmuted, () => {
			if (!cancelled) {
				syncAllRemoteParticipants(room);
				updateLocalVideoFromRoom();
			}
		});
		room.on(RoomEvent.LocalTrackPublished, () => {
			if (!cancelled) updateLocalVideoFromRoom();
		});
		room.on(RoomEvent.LocalTrackUnpublished, () => {
			if (!cancelled) updateLocalVideoFromRoom();
		});
		room.on(RoomEvent.ParticipantPermissionsChanged, (_prev, participant) => {
			if (cancelled || !participant.isLocal) return;
			const allowedAudio = checkLiveKitAudioPermission(
				participant,
				serverCanPublishAudio,
			);
			setSfuCanPublishAudio(allowedAudio);
			if (!allowedAudio) {
				void room.localParticipant.setMicrophoneEnabled(false).catch(() => {});
				setMicEnabled(false);
			}
		});
		room.on(RoomEvent.MediaDevicesChanged, () => {
			if (!cancelled) void refreshDevices();
		});
		room.on(RoomEvent.Disconnected, () => {
			if (!cancelled) {
				setConnectionState(ConnectionState.Disconnected);
				setRemoteMediaByIdentity({});
				setLocalVideoTrack(null);
				setMicEnabled(false);
				setCameraEnabled(false);
			}
		});

		const wsUrl = normalizeLiveKitUrl(joinInfo.url);
		void room
			.connect(wsUrl, joinInfo.token)
			.then(() => {
				if (cancelled) {
					void room.disconnect();
					return;
				}
				setConnectionState(room.state);
				setSfuCanPublishAudio(
					checkLiveKitAudioPermission(
						room.localParticipant,
						joinInfo.canPublishAudio,
					),
				);
				syncAllRemoteParticipants(room);
				void refreshDevices();
			})
			.catch((err: unknown) => {
				if (cancelled) return;
				setConnectionState(ConnectionState.Disconnected);
				setMediaError(
					err instanceof Error
						? err.message
						: "Unable to connect to the live video server.",
				);
			});

		return () => {
			cancelled = true;
			roomRef.current = null;
			void room.disconnect();
		};
	}, [
		joinInfo,
		refreshDevices,
		serverCanPublishAudio,
		stopSandboxStream,
		syncAllRemoteParticipants,
	]);

	const toggleMic = useCallback(async () => {
		if (!canPublishAudio || isTogglingMic) return;
		setIsTogglingMic(true);
		setMediaError(null);
		const nextEnabled = !micEnabled;

		try {
			if (mode === "livekit" && roomRef.current) {
				await roomRef.current.localParticipant.setMicrophoneEnabled(
					nextEnabled,
					selectedAudioDeviceId
						? { deviceId: selectedAudioDeviceId }
						: undefined,
				);
				setMicEnabled(nextEnabled);
				void refreshDevices();
			} else if (mode === "sandbox") {
				if (nextEnabled) {
					if (
						typeof navigator === "undefined" ||
						!navigator.mediaDevices?.getUserMedia
					) {
						throw new Error(
							"Microphone access is not available in this browser.",
						);
					}
					const audioStream = await navigator.mediaDevices.getUserMedia({
						audio: selectedAudioDeviceId
							? { deviceId: { exact: selectedAudioDeviceId } }
							: true,
					});
					const base = sandboxStreamRef.current ?? new MediaStream();
					for (const track of audioStream.getAudioTracks()) {
						base.addTrack(track);
					}
					sandboxStreamRef.current = base;
					setMicEnabled(true);
					void refreshDevices();
				} else {
					const base = sandboxStreamRef.current;
					if (base) {
						for (const track of base.getAudioTracks()) {
							track.stop();
							base.removeTrack(track);
						}
					}
					setMicEnabled(false);
				}
			}
		} catch (err) {
			setMediaError(
				err instanceof Error
					? err.message
					: "Could not access microphone. Check browser permissions.",
			);
			setMicEnabled(false);
		} finally {
			setIsTogglingMic(false);
		}
	}, [
		canPublishAudio,
		isTogglingMic,
		micEnabled,
		mode,
		refreshDevices,
		selectedAudioDeviceId,
	]);

	const toggleCamera = useCallback(async () => {
		if (!canPublishVideo || isTogglingCamera) return;
		setIsTogglingCamera(true);
		setMediaError(null);
		const nextEnabled = !cameraEnabled;

		try {
			if (mode === "livekit" && roomRef.current) {
				await roomRef.current.localParticipant.setCameraEnabled(
					nextEnabled,
					selectedVideoDeviceId
						? { deviceId: selectedVideoDeviceId }
						: undefined,
				);
				const camPub = roomRef.current.localParticipant.getTrackPublication(
					Track.Source.Camera,
				);
				const track =
					camPub?.track && camPub.track.kind === Track.Kind.Video
						? (camPub.track as LocalVideoTrack)
						: null;
				setLocalVideoTrack(nextEnabled ? track : null);
				setCameraEnabled(nextEnabled && Boolean(track));
				void refreshDevices();
			} else if (mode === "sandbox") {
				if (nextEnabled) {
					if (
						typeof navigator === "undefined" ||
						!navigator.mediaDevices?.getUserMedia
					) {
						throw new Error("Camera access is not available in this browser.");
					}
					const videoStream = await navigator.mediaDevices.getUserMedia({
						video: selectedVideoDeviceId
							? { deviceId: { exact: selectedVideoDeviceId } }
							: true,
					});
					const base = sandboxStreamRef.current ?? new MediaStream();
					for (const track of base.getVideoTracks()) {
						track.stop();
						base.removeTrack(track);
					}
					for (const track of videoStream.getVideoTracks()) {
						base.addTrack(track);
					}
					sandboxStreamRef.current = base;
					setLocalSandboxStream(new MediaStream(base.getVideoTracks()));
					setCameraEnabled(true);
					void refreshDevices();
				} else {
					const base = sandboxStreamRef.current;
					if (base) {
						for (const track of base.getVideoTracks()) {
							track.stop();
							base.removeTrack(track);
						}
					}
					setLocalSandboxStream(null);
					setCameraEnabled(false);
				}
			}
		} catch (err) {
			setMediaError(
				err instanceof Error
					? err.message
					: "Could not access camera. Check browser permissions.",
			);
			setCameraEnabled(false);
		} finally {
			setIsTogglingCamera(false);
		}
	}, [
		cameraEnabled,
		canPublishVideo,
		isTogglingCamera,
		mode,
		refreshDevices,
		selectedVideoDeviceId,
	]);

	const switchAudioDevice = useCallback(
		async (deviceId: string) => {
			setSelectedAudioDeviceId(deviceId);
			if (mode === "livekit" && roomRef.current) {
				try {
					await roomRef.current.switchActiveDevice("audioinput", deviceId);
				} catch (err) {
					setMediaError(
						err instanceof Error
							? err.message
							: "Failed to switch microphone device.",
					);
				}
			}
		},
		[mode],
	);

	const switchVideoDevice = useCallback(
		async (deviceId: string) => {
			setSelectedVideoDeviceId(deviceId);
			if (mode === "livekit" && roomRef.current) {
				try {
					await roomRef.current.switchActiveDevice("videoinput", deviceId);
				} catch (err) {
					setMediaError(
						err instanceof Error
							? err.message
							: "Failed to switch camera device.",
					);
				}
			}
		},
		[mode],
	);

	const disconnect = useCallback(async () => {
		stopSandboxStream();
		setLocalVideoTrack(null);
		setMicEnabled(false);
		setCameraEnabled(false);
		setRemoteMediaByIdentity({});
		const room = roomRef.current;
		roomRef.current = null;
		if (room) {
			await room.disconnect();
		}
		setConnectionState("idle");
	}, [stopSandboxStream]);

	return {
		mode,
		connectionState,
		canPublishAudio,
		canPublishVideo,
		micEnabled,
		cameraEnabled,
		localVideoTrack,
		localSandboxStream,
		remoteMediaByIdentity,
		audioDevices,
		videoDevices,
		selectedAudioDeviceId,
		selectedVideoDeviceId,
		mediaError,
		isTogglingMic,
		isTogglingCamera,
		toggleMic,
		toggleCamera,
		switchAudioDevice,
		switchVideoDevice,
		refreshDevices,
		disconnect,
	};
}
