import { Cache, environment } from "@raycast/api";
import { spawn } from "child_process";
import path from "path";
import fs from "fs";

const PID_KEY = "yamabiko-pid";
const DELAY_KEY = "yamabiko-delay";
const cache = new Cache();

export const getScriptPath = () => {
  return path.join(environment.assetsPath, "yamabiko.swift");
};

export const isYamabikoRunning = (): boolean => {
  const pidStr = cache.get(PID_KEY);
  if (!pidStr) return false;

  const pid = parseInt(pidStr, 10);
  try {
    // プロセスの存在確認 (シグナル0を送る)
    process.kill(pid, 0);
    return true;
  } catch (e) {
    // プロセスが存在しない場合
    cache.remove(PID_KEY);
    return false;
  }
};

export const getDelay = (): string => {
    return cache.get(DELAY_KEY) || "300";
}

export const setDelay = (delay: string) => {
    cache.set(DELAY_KEY, delay);
}

export const startYamabikoProcess = (delayMs: string = "300") => {
  if (isYamabikoRunning()) {
    stopYamabikoProcess();
  }

  const scriptPath = getScriptPath();
  
  // Swiftスクリプトをデタッチモードで起動
  const child = spawn("swift", [scriptPath, delayMs], {
    detached: true,
    stdio: "ignore", // stdioを無視しないと親プロセスが終了待ちになることがある
  });

  if (child.pid) {
    cache.set(PID_KEY, child.pid.toString());
    child.unref(); // 親プロセスから切り離す
    return true;
  }
  
  return false;
};

export const stopYamabikoProcess = () => {
  const pidStr = cache.get(PID_KEY);
  if (!pidStr) return false;

  const pid = parseInt(pidStr, 10);
  try {
    process.kill(pid); // SIGTERM
    cache.remove(PID_KEY);
    return true;
  } catch (e) {
    console.error("Failed to kill process:", e);
    // 既に死んでいる場合など
    cache.remove(PID_KEY);
    return false;
  }
};

