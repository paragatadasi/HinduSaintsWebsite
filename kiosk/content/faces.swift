import Foundation
import Vision
import ImageIO
// usage: faces <root> < list-of-relative-paths  -> JSON {path: {w,h,faces:[[cx,cy,w,h,conf]...]}} in fractions, origin top-left
let root = CommandLine.arguments[1]
var out: [String: Any] = [:]
let lock = NSLock()
var paths: [String] = []
while let l = readLine() { if !l.isEmpty { paths.append(l) } }
DispatchQueue.concurrentPerform(iterations: paths.count) { i in
  let p = paths[i]
  guard let src = CGImageSourceCreateWithURL(URL(fileURLWithPath: root + "/" + p) as CFURL, nil), let img = CGImageSourceCreateImageAtIndex(src, 0, nil) else { return }
  let r = VNDetectFaceRectanglesRequest()
  try? VNImageRequestHandler(cgImage: img, options: [:]).perform([r])
  let f = (r.results ?? []).map { o -> [Double] in let b = o.boundingBox; return [b.midX, 1 - b.midY, b.width, b.height, Double(o.confidence)].map { (Double($0) * 10000).rounded() / 10000 } }
  lock.lock(); out[p] = ["w": img.width, "h": img.height, "faces": f]; lock.unlock()
}
let d = try! JSONSerialization.data(withJSONObject: out, options: [.sortedKeys]); print(String(data: d, encoding: .utf8)!)
