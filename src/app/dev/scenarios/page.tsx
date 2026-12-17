import type { Metadata } from "next";
import DevScenariosView from "./dev-scenarios-view";

export const metadata: Metadata = {
	title: "Development scenarios",
};

export default function DevScenariosPage() {
	return <DevScenariosView />;
}
