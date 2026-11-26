import { createFileRoute } from "@tanstack/react-router";
import { TrayPage } from "@/features/tray/tray-page";

export const Route = createFileRoute("/tray")({ component: TrayPage });
