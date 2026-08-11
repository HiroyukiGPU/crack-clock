"use client";

import { useMemo, useState } from "react";

const hashTypes = [
  { id: "ntlm", label: "NTLM", detail: "高速・saltなし" },
  { id: "sha256", label: "SHA-256", detail: "高速ハッシュ" },
  { id: "bcrypt", label: "bcrypt cost 10", detail: "低速・反復あり" },
  { id: "argon2", label: "Argon2id", detail: "OWASP最小設定" },
] as const;

const devices = [
  { id: "intel", name: "Intel Core i9-14900K", kind: "デスクトップCPU", rates: { ntlm: 8e9, sha256: 6.5e8, bcrypt: 1e3, argon2: 250 }, evidence: "同世代CPU資料からの概算", confidence: "推計" },
  { id: "rtx4090", name: "NVIDIA RTX 4090 × 1", kind: "ハイエンドGPU", rates: { ntlm: 271.9e9, sha256: 22.1384e9, bcrypt: 7e3, argon2: 1200 }, evidence: "Hashcat v7実測を中心に採用", confidence: "実測＋推計" },
  { id: "rig8", name: "NVIDIA RTX 4090 × 8", kind: "専用GPUリグ", rates: { ntlm: 1.9939e12, sha256: 177.1e9, bcrypt: 56e3, argon2: 8600 }, evidence: "NTLM実測・他は線形近似", confidence: "実測＋推計" },
  { id: "frontier", name: "Frontier規模（37,632 GPU）", kind: "スーパーコンピューター級", rates: { ntlm: 3.95e15, sha256: 3.95e14, bcrypt: 2.63e9, argon2: 26.3e6 }, evidence: "MI250X数×70%効率の理論外挿", confidence: "理論推計" },
] as const;

const units = [
  [60, "秒"], [60, "分"], [24, "時間"], [365.25, "日"], [100, "年"],
  [10, "世紀"], [1000, "千年"],
] as const;

function formatDuration(seconds: number) {
  if (!Number.isFinite(seconds) || seconds > 3.154e27) return "宇宙年齢をはるかに超える";
  if (seconds < 1) return `${Math.max(seconds * 1000, 0.001).toLocaleString("ja-JP", { maximumFractionDigits: 2 })}ミリ秒`;
  let value = seconds;
  let label = "秒";
  for (const [divider, next] of units) {
    if (value < divider) break;
    value /= divider;
    label = next;
  }
  return `${value.toLocaleString("ja-JP", { maximumSignificantDigits: 3 })}${label}`;
}

function classCount(password: string) {
  let size = 0;
  const labels: string[] = [];
  if (/[a-z]/.test(password)) { size += 26; labels.push("英小文字"); }
  if (/[A-Z]/.test(password)) { size += 26; labels.push("英大文字"); }
  if (/[0-9]/.test(password)) { size += 10; labels.push("数字"); }
  if (/[^A-Za-z0-9\s]/u.test(password)) { size += 33; labels.push("記号"); }
  if (Array.from(password).some((char) => (char.codePointAt(0) ?? 0) > 127)) { size += 100; labels.push("Unicode"); }
  if (/\s/u.test(password)) { size += 1; labels.push("空白"); }
  return { size: Math.max(size, 1), labels };
}

const common = new Set(["password", "password1", "123456", "12345678", "qwerty", "letmein", "admin", "welcome", "iloveyou", "password123"]);

export default function Home() {
  const [password, setPassword] = useState("Correct-Horse-47!");
  const [visible, setVisible] = useState(false);
  const [deviceId, setDeviceId] = useState<(typeof devices)[number]["id"]>("rtx4090");
  const [hashId, setHashId] = useState<(typeof hashTypes)[number]["id"]>("ntlm");

  const estimate = useMemo(() => {
    const chars = Array.from(password);
    const { size, labels } = classCount(password);
    const device = devices.find((item) => item.id === deviceId)!;
    const rate = device.rates[hashId];
    const combinations = Math.pow(size, chars.length);
    const averageSeconds = combinations / rate / 2;
    const bits = chars.length * Math.log2(size);
    const isCommon = common.has(password.toLowerCase());
    return { length: chars.length, size, labels, rate, device, averageSeconds: isCommon ? 0.1 / rate : averageSeconds, bits, isCommon };
  }, [password, deviceId, hashId]);

  const strength = Math.max(2, Math.min(100, (Math.log10(Math.max(estimate.averageSeconds, 0.001)) + 4) * 6));

  return (
    <main>
      <header className="nav">
        <a className="brand" href="#top" aria-label="Crack Clock ホーム"><span className="brandMark">CC</span> CRACK CLOCK</a>
        <nav aria-label="ページ内ナビゲーション"><a href="#method">計算方法</a><a href="#sources">出典</a></nav>
      </header>

      <section className="hero" id="top">
        <div className="eyebrow"><span /> パスワード耐性シミュレーター</div>
        <h1>そのパスワード、<br /><em>いつまで</em>耐えられる？</h1>
        <p className="lead">攻撃条件を切り替えて、総当たりによる解読時間の目安を比較。入力内容はブラウザの外へ送信されません。</p>

        <div className="calculator">
          <div className="inputPanel">
            <label htmlFor="password">試したいパスワード</label>
            <div className="passwordRow">
              <input id="password" type={visible ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="off" spellCheck={false} aria-describedby="privacy" />
              <button className="reveal" onClick={() => setVisible(!visible)} aria-label={visible ? "パスワードを隠す" : "パスワードを表示する"}>{visible ? "隠す" : "表示"}</button>
            </div>
            <p className="privacy" id="privacy"><span>●</span> 完全ローカル計算・通信なし</p>
            <div className="selectors">
              <label>攻撃端末<select value={deviceId} onChange={(e) => setDeviceId(e.target.value as typeof deviceId)}>{devices.map((device) => <option key={device.id} value={device.id}>{device.name}</option>)}</select></label>
              <label>漏えいしたハッシュ形式<select value={hashId} onChange={(e) => setHashId(e.target.value as typeof hashId)}>{hashTypes.map((hash) => <option key={hash.id} value={hash.id}>{hash.label} — {hash.detail}</option>)}</select></label>
            </div>
            <div className="deviceNote"><span>{estimate.device.confidence}</span><p><strong>{estimate.device.kind}</strong>{estimate.device.evidence}</p></div>
          </div>

          <div className="resultPanel" aria-live="polite">
            <p className="resultLabel">{estimate.device.name} × {hashTypes.find((hash) => hash.id === hashId)!.label}</p>
            <div className="resultValue">{password ? formatDuration(estimate.averageSeconds) : "—"}</div>
            <div className="meter"><span style={{ width: `${password ? strength : 0}%` }} /></div>
            <p className="rate">試行速度 <strong>{estimate.rate.toLocaleString("ja-JP", { maximumSignificantDigits: 4 })}</strong> 回/秒</p>
            {estimate.isCommon && <p className="warning">よく使われるパスワードは、総当たりより先に辞書攻撃で推測されます。</p>}
            <div className="stats">
              <div><span>文字数</span><strong>{estimate.length}</strong></div>
              <div><span>推定文字集合</span><strong>{estimate.size}</strong></div>
              <div><span>理論エントロピー</span><strong>{estimate.bits.toFixed(1)} bit</strong></div>
            </div>
            <p className="classes">検出: {estimate.labels.join("・") || "—"}</p>
          </div>
        </div>
      </section>

      <section className="comparison" id="method">
        <div className="sectionHead"><span>01 / ATTACK SURFACE</span><h2>同じ文字列でも、<br />保管方法で桁が変わる。</h2></div>
        <div className="cards">
          {devices.map((device, index) => {
            const rate = device.rates[hashId];
            const seconds = Math.pow(estimate.size, estimate.length) / rate / 2;
            return <article className="attackCard" key={device.id}><span className="cardNo">0{index + 1} · {device.confidence}</span><p>{device.name}</p><strong>{password ? formatDuration(estimate.isCommon ? .1 / rate : seconds) : "—"}</strong><small>{rate.toLocaleString("ja-JP", { maximumSignificantDigits: 4 })} guesses / sec</small></article>;
          })}
        </div>
        <div className="formula">
          <div><span className="formulaLabel">MODEL</span><code>平均時間 = 文字集合<sup>文字数</sup> ÷ 試行速度 ÷ 2</code></div>
          <p>選択したハッシュ形式の端末別速度を使う総当たりモデルです。実測のない組み合わせはベンチマーク比と並列効率から外挿。人が作った語句は辞書攻撃でもっと早く推測されます。</p>
        </div>
      </section>

      <section className="guidance">
        <div className="sectionHead"><span>02 / WHAT WORKS</span><h2>強さは、複雑さより<br />「長さ」と「固有性」。</h2></div>
        <div className="tips">
          <article><b>15+</b><h3>長くする</h3><p>NISTは単要素認証で最低15文字を要求。覚えやすい複数語や、生成された長い文字列を。</p></article>
          <article><b>1×</b><h3>使い回さない</h3><p>サイトごとに固有のパスワードを。管理には信頼できるパスワードマネージャーを使う。</p></article>
          <article><b>MFA</b><h3>多要素認証を足す</h3><p>パスワードが漏れても、別の要素が不正ログインを食い止める。</p></article>
        </div>
      </section>

      <section className="sources" id="sources">
        <div className="sectionHead"><span>03 / SOURCES & LIMITS</span><h2>数字の根拠と、<br />この推定の限界。</h2></div>
        <div className="sourceGrid">
          <div className="sourceCopy"><p>端末とハッシュ形式の組み合わせごとに速度を変えています。RTX 4090のNTLM・SHA-256、8枚構成のNTLMは公開実測値。Intel CPU、Argon2id、スーパーコンピューター級は明示的な推計です。</p><p>Frontier規模は実際に同機がパスワード解析へ使われたという意味ではありません。公式の37,632基というGPU数に、並列効率70%と保守的な単体性能を掛けた思考実験です。</p></div>
          <ol>
            <li><a href="https://pages.nist.gov/800-63-4/sp800-63b.html" target="_blank" rel="noreferrer"><span>NIST SP 800-63B-4</span><small>長さ、ブロックリスト、レート制限</small></a></li>
            <li><a href="https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html" target="_blank" rel="noreferrer"><span>OWASP Password Storage</span><small>Argon2id・salt・work factor</small></a></li>
            <li><a href="https://hashcat.net/forum/showthread.php?tid=13338" target="_blank" rel="noreferrer"><span>Hashcat RTX 4090 benchmark</span><small>オフライン攻撃の実測速度</small></a></li>
            <li><a href="https://www.openwall.com/presentations/OffensiveCon2024-Password-Cracking/" target="_blank" rel="noreferrer"><span>Openwall: Password Cracking 2024</span><small>RTX 4090 × 8 のNTLM実測</small></a></li>
            <li><a href="https://www.olcf.ornl.gov/2022/08/17/ornl-celebrates-launch-of-frontier-the-worlds-fastest-supercomputer/" target="_blank" rel="noreferrer"><span>ORNL Frontier architecture</span><small>9,408ノード・37,632 GPU</small></a></li>
          </ol>
        </div>
      </section>

      <footer><span>CRACK CLOCK</span><p>教育・防御目的の推定ツール / 2026</p><a href="#top">上へ ↑</a></footer>
    </main>
  );
}
