import AVFoundation
import Foundation

// コマンドライン引数の解析
let args = CommandLine.arguments
var delayTime: TimeInterval = 0.3 // デフォルト 300ms

if args.count > 1, let delayArg = Double(args[1]) {
    delayTime = delayArg / 1000.0 // ms to seconds
}

class YamabikoEngine {
    let engine = AVAudioEngine()
    let delay = AVAudioUnitDelay()
    
    func start(delaySeconds: TimeInterval) {
        let input = engine.inputNode
        let output = engine.outputNode
        
        // 遅延エフェクトの設定
        delay.delayTime = delaySeconds
        delay.feedback = 0 // フィードバック（繰り返し）はなし
        delay.wetDryMix = 100 // エフェクト音のみ出力（原音は遅れて聞こえる）
        
        engine.attach(delay)
        
        let format = input.inputFormat(forBus: 0)
        
        // 接続: Input -> Delay -> Output
        engine.connect(input, to: delay, format: format)
        engine.connect(delay, to: output, format: format)
        
        do {
            try engine.start()
            print("Yamabiko started with delay: \(delaySeconds)s")
            
            // 標準入力を監視して終了を受け付ける（必要に応じて）
            // 今回はプロセス終了まで走り続ける
        } catch {
            print("Error starting audio engine: \(error)")
            exit(1)
        }
    }
}

let yamabiko = YamabikoEngine()
yamabiko.start(delaySeconds: delayTime)

// プロセスを維持する
RunLoop.main.run()

