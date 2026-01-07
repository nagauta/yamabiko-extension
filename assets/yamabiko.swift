import AVFoundation
import Foundation

// 標準エラー出力へのヘルパー
func logError(_ message: String) {
    fputs("\(message)\n", stderr)
}

// コマンドライン引数の解析
let args = CommandLine.arguments
var delayTime: TimeInterval = 0.3 // デフォルト 300ms

if args.count > 1, let delayArg = Double(args[1]) {
    delayTime = delayArg / 1000.0 // ms to seconds
}

class YamabikoEngine {
    let engine = AVAudioEngine()
    let delay = AVAudioUnitDelay()
    var lastPrintTime = Date()
    
    func start(delaySeconds: TimeInterval) {
        let input = engine.inputNode
        let output = engine.outputNode
        
        let format = input.inputFormat(forBus: 0)
        
        if format.sampleRate == 0 || format.channelCount == 0 {
            logError("Error: Invalid audio format (SampleRate: \(format.sampleRate), Channels: \(format.channelCount))")
            exit(1)
        }
        
        // 遅延エフェクトの設定
        delay.delayTime = delaySeconds
        delay.feedback = 0
        delay.wetDryMix = 100
        
        engine.attach(delay)
        
        // 接続: Input -> Delay -> Output
        engine.connect(input, to: delay, format: format)
        engine.connect(delay, to: output, format: format)
        
        // ビジュアライザー用のTap
        input.installTap(onBus: 0, bufferSize: 1024, format: format) { buffer, time in
            guard let channelData = buffer.floatChannelData else { return }
            let channelPointer = channelData.pointee
            let frameLength = Int(buffer.frameLength)
            
            // パフォーマンス最適化：サンプリング間引き
            // 変数名を strideStep に変更して stride関数との衝突を避ける
            let strideStep = 8 
            var sum: Float = 0
            var count = 0
            
            // Swiftのstride関数を使用
            for i in stride(from: 0, to: frameLength, by: strideStep) {
                let sample = channelPointer[i]
                sum += sample * sample
                count += 1
            }
            
            if count > 0 {
                let rms = sqrt(sum / Float(count))
                
                // 30fps制限 (約33ms)
                let now = Date()
                if now.timeIntervalSince(self.lastPrintTime) >= 0.033 {
                    // 出力用レベル調整
                    let amplified = min(rms * 5.0, 1.0)
                    print(String(format: "LEVEL:%.4f", amplified))
                    fflush(stdout)
                    self.lastPrintTime = now
                }
            }
        }
        
        do {
            engine.prepare()
            try engine.start()
            logError("Yamabiko Engine Started with delay: \(delaySeconds)s")
        } catch {
            logError("Error starting audio engine: \(error)")
            exit(1)
        }
    }
}

let yamabiko = YamabikoEngine()
yamabiko.start(delaySeconds: delayTime)

// RunLoopでメインスレッドを維持
RunLoop.main.run()
