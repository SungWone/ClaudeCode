// 앱에 담은 화면 파일(web 폴더)을 sayeongri://app 주소로 내준다. 녹음은 구간(Range) 요청에도 답해야 재생된다.
import Foundation
import WebKit

let appScheme = "sayeongri", appOrigin = "sayeongri://app"

final class WebFiles: NSObject, WKURLSchemeHandler {
    private let root = Bundle.main.resourceURL!.appendingPathComponent("web").standardizedFileURL
    private let types = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "css": "text/css; charset=utf-8", "txt": "text/plain; charset=utf-8", "ttf": "font/ttf", "mp3": "audio/mpeg"]

    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return }
        let path = url.path.isEmpty || url.path == "/" ? "/index.html" : url.path
        let file = root.appendingPathComponent(path).standardizedFileURL
        guard url.host == "app", file.path.hasPrefix(root.path + "/"), var body = try? Data(contentsOf: file, options: .mappedIfSafe) else { return answer(task, url, 404, [:], Data()) }
        var head = ["Content-Type": types[file.pathExtension.lowercased()] ?? "application/octet-stream", "Accept-Ranges": "bytes", "Cache-Control": "no-cache"], status = 200
        if let r = task.request.value(forHTTPHeaderField: "Range"), r.hasPrefix("bytes="), !body.isEmpty {
            let total = body.count, p = r.dropFirst(6).split(separator: "-", omittingEmptySubsequences: false)
            var a = Int(p.first ?? "") ?? 0, b = p.count > 1 ? Int(p[1]) ?? total - 1 : total - 1
            if p.first == "", p.count > 1, let n = Int(p[1]) { a = max(0, total - n); b = total - 1 }
            b = min(b, total - 1)
            guard a <= b else { return answer(task, url, 416, ["Content-Range": "bytes */\(total)"], Data()) }
            body = body.subdata(in: a..<(b + 1)); status = 206; head["Content-Range"] = "bytes \(a)-\(b)/\(total)"
        }
        answer(task, url, status, head, body)
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {} // 답은 start 안에서 바로 끝난다

    private func answer(_ task: WKURLSchemeTask, _ url: URL, _ status: Int, _ head: [String: String], _ body: Data) {
        var h = head; h["Content-Length"] = String(body.count)
        task.didReceive(HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: h)!); task.didReceive(body); task.didFinish()
    }
}
