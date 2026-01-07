import { Form, ActionPanel, Action, showToast, Toast, environment, Icon } from "@raycast/api";
import { useState, useEffect, useRef } from "react";
import { spawn, ChildProcess } from "child_process";
import path from "path";

export default function Command() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [delayMs, setDelayMs] = useState("300");
  const processRef = useRef<ChildProcess | null>(null);

  // assetsディレクトリにあるSwiftスクリプトのパスを取得
  const scriptPath = path.join(environment.assetsPath, "yamabiko.swift");

  // コンポーネントのアンマウント時にプロセスを確実に終了する
  useEffect(() => {
    return () => {
      stopYamabiko();
    };
  }, []);

  const startYamabiko = async () => {
    if (isPlaying) return;

    try {
      const delay = parseInt(delayMs);
      if (isNaN(delay) || delay < 0) {
        showToast({ style: Toast.Style.Failure, title: "無効な遅延時間です" });
        return;
      }

      // Swiftスクリプトを子プロセスとして実行
      // 引数として遅延時間(ms)を渡す
      const child = spawn("swift", [scriptPath, delayMs]);

      child.stdout.on("data", (data: Buffer) => {
        console.log(`stdout: ${data.toString()}`);
      });

      child.stderr.on("data", (data: Buffer) => {
        console.error(`stderr: ${data.toString()}`);
      });

      child.on("error", (err: Error) => {
        console.error(err);
        showToast({ style: Toast.Style.Failure, title: "Yamabikoの起動に失敗しました", message: err.message });
        setIsPlaying(false);
      });

      child.on("exit", (code: number | null) => {
        console.log(`Child process exited with code ${code}`);
        // 意図的な停止でない場合のみ状態を更新
        if (processRef.current) {
          setIsPlaying(false);
          processRef.current = null;
        }
      });

      processRef.current = child;
      setIsPlaying(true);
      showToast({ style: Toast.Style.Success, title: "Yamabikoを開始しました" });

    } catch (error) {
      showToast({ style: Toast.Style.Failure, title: "エラーが発生しました", message: String(error) });
    }
  };

  const stopYamabiko = () => {
    if (processRef.current) {
      processRef.current.kill();
      processRef.current = null;
    }
    setIsPlaying(false);
  };

  const toggleYamabiko = () => {
    if (isPlaying) {
      stopYamabiko();
      showToast({ title: "Yamabikoを停止しました" });
    } else {
      startYamabiko();
    }
  };

  return (
    <Form
      actions={
        <ActionPanel>
          <Action
            title={isPlaying ? "停止 (Stop)" : "開始 (Start)"}
            onAction={toggleYamabiko}
            icon={isPlaying ? Icon.Stop : Icon.Play}
          />
        </ActionPanel>
      }
    >
      <Form.Description text="マイク入力を遅延させて再生します（山彦効果）。" />

      <Form.TextField
        id="delay"
        title="遅延時間 (ms)"
        placeholder="300"
        value={delayMs}
        onChange={setDelayMs}
        info="音声が返ってくるまでの遅延時間（ミリ秒）"
      />

      <Form.Separator />

      <Form.Description
        title="ステータス"
        text={isPlaying ? "🔊 動作中 (マイクON)" : "🔇 停止中"}
      />
    </Form>
  );
}
