"use client";

import type {
	LocalVideoTrack,
	RemoteAudioTrack,
	RemoteVideoTrack,
} from "livekit-client";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface LiveVideoElementProps {
	track?: LocalVideoTrack | RemoteVideoTrack | null;
	mediaStream?: MediaStream | null;
	muted?: boolean;
	mirror?: boolean;
	className?: string;
}

/**
 * Attaches a LiveKit video track (or browser MediaStream preview) to a `<video>` element
 * and detaches cleanly on track swap or unmount.
 */
export function LiveVideoElement({
	track,
	mediaStream,
	muted = false,
	mirror = false,
	className,
}: LiveVideoElementProps) {
	const videoRef = useRef<HTMLVideoElement | null>(null);

	useEffect(() => {
		const el = videoRef.current;
		if (!el) return;

		if (track) {
			track.attach(el);
			return () => {
				track.detach(el);
			};
		}

		if (mediaStream) {
			el.srcObject = mediaStream;
			return () => {
				if (el.srcObject === mediaStream) {
					el.srcObject = null;
				}
			};
		}

		el.srcObject = null;
		return undefined;
	}, [track, mediaStream]);

	return (
		<video
			ref={videoRef}
			autoPlay
			playsInline
			muted={muted}
			className={cn(
				"size-full object-cover",
				mirror && "-scale-x-100",
				className,
			)}
		/>
	);
}

/**
 * Plays a subscribed LiveKit remote audio track cleanly.
 */
export function LiveRemoteAudio({ track }: { track: RemoteAudioTrack }) {
	const audioRef = useRef<HTMLAudioElement | null>(null);

	useEffect(() => {
		const el = audioRef.current;
		if (!el) return;
		track.attach(el);
		return () => {
			track.detach(el);
		};
	}, [track]);

	return (
		<audio ref={audioRef} autoPlay playsInline>
			<track kind="captions" />
		</audio>
	);
}
