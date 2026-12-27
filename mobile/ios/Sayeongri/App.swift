// 4영리에 대해서 들어보셨습니까? iPhone·iPad 앱(iOS 15 이상). 화면은 웹판과 같고, 카드 저장과 바탕색만 이 프로그램이 맡는다.
import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ app: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool { true }
    func application(_ app: UIApplication, configurationForConnecting s: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let c = UISceneConfiguration(name: nil, sessionRole: s.role); c.delegateClass = SceneDelegate.self; return c
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let s = scene as? UIWindowScene else { return }
        window = UIWindow(windowScene: s); window?.rootViewController = PageController(); window?.makeKeyAndVisible()
    }
}

final class PageController: UIViewController, WKNavigationDelegate, WKScriptMessageHandler {
    private var web: WKWebView!, light = false
    override var preferredStatusBarStyle: UIStatusBarStyle { light ? .darkContent : .lightContent }
    override func viewDidLoad() {
        super.viewDidLoad()
        let c = WKWebViewConfiguration(); c.setURLSchemeHandler(WebFiles(), forURLScheme: appScheme)
        c.allowsInlineMediaPlayback = true; c.mediaTypesRequiringUserActionForPlayback = []
        c.userContentController.addUserScript(WKUserScript(source: "window.SandNative = { save: b => webkit.messageHandlers.save.postMessage(b), tint: c => webkit.messageHandlers.tint.postMessage(c) };", injectionTime: .atDocumentStart, forMainFrameOnly: true))
        c.userContentController.add(self, name: "save"); c.userContentController.add(self, name: "tint")
        web = WKWebView(frame: .zero, configuration: c); web.isOpaque = false; web.scrollView.bounces = false; web.navigationDelegate = self
        web.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(web)
        #if DEBUG
        if #available(iOS 16.4, *) { web.isInspectable = true }
        #endif
        let g = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([web.topAnchor.constraint(equalTo: g.topAnchor), web.bottomAnchor.constraint(equalTo: g.bottomAnchor), web.leadingAnchor.constraint(equalTo: g.leadingAnchor), web.trailingAnchor.constraint(equalTo: g.trailingAnchor)])
        tint("#1b0c05"); web.load(URLRequest(url: URL(string: appOrigin + "/index.html")!))
    }
    private func tint(_ hex: String) {
        guard hex.count == 7, let n = Int(hex.dropFirst(), radix: 16) else { return }
        let r = CGFloat(n >> 16 & 255) / 255, g = CGFloat(n >> 8 & 255) / 255, b = CGFloat(n & 255) / 255, bg = UIColor(red: r, green: g, blue: b, alpha: 1)
        view.backgroundColor = bg; web.backgroundColor = bg; web.scrollView.backgroundColor = bg; light = r + g + b > 1.5
        overrideUserInterfaceStyle = light ? .light : .dark; setNeedsStatusBarAppearanceUpdate()
    }
    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let s = m.body as? String else { return }
        if m.name == "tint" { return tint(s) }
        guard let d = Data(base64Encoded: s), let img = UIImage(data: d) else { return saved(false) }
        UIImageWriteToSavedPhotosAlbum(img, self, #selector(done(_:error:context:)), nil)
    }
    @objc private func done(_ i: UIImage, error: Error?, context: UnsafeRawPointer) { saved(error == nil) }
    private func saved(_ ok: Bool) { web.evaluateJavaScript("window.sandSaved && sandSaved(\(ok))", completionHandler: nil) }
    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) { decisionHandler(a.request.url?.scheme == appScheme ? .allow : .cancel) }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.reload() }
}
