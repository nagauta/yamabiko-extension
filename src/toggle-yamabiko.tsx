import { showToast, Toast, launchCommand, LaunchType, updateCommandMetadata } from "@raycast/api";
import { isYamabikoRunning, startYamabikoProcess, stopYamabikoProcess, getDelay } from "./utils/process-manager";

export default async function Command() {
    try {
        if (isYamabikoRunning()) {
            stopYamabikoProcess();
            await updateCommandMetadata({ subtitle: "OFF" });
            await showToast({
                style: Toast.Style.Success,
                title: "Yamabiko stopped",
                message: "マイクの遅延再生を停止しました",
            });
        } else {
            const delay = getDelay();
            const success = startYamabikoProcess(delay);
            if (success) {
                await updateCommandMetadata({ subtitle: "ON ılılılı" });
                await showToast({
                    style: Toast.Style.Success,
                    title: "Yamabiko started",
                    message: `遅延時間: ${delay}ms`,
                });
            } else {
                await showToast({
                    style: Toast.Style.Failure,
                    title: "Failed to start",
                    message: "プロセスの起動に失敗しました",
                });
            }
        }
    } catch (error) {
        await showToast({
            style: Toast.Style.Failure,
            title: "Error",
            message: String(error),
        });
    }
}

