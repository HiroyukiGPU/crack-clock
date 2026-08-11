"use client";

import { useMemo, useState } from "react";

const scenarios = [
  { id: "online", label: "オンライン攻撃", rate: 10, note: "レート制限あり（10回/秒）" },
  { id: "slow", label: "低速KDFの流出", rate: 100_000, note: "Argon2id / bcrypt 等（10万回/秒）" },
  { id: "fast", label: "高速ハッシュの流出", rate: 100_000_000_000, note: "高速GPU想定（1,000億回/秒）" },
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
  const [scenario, setScenario] = useState<(typeof scenarios)[number]["id"]>("fast");

  const estimate = useMemo(() => {
    const chars = Array.from(password);
    const { size, labels } = classCount(password);
    const rate = scenarios.find((item) => item.id === scenario)!.rate;
    const combinations = Math.pow(size, chars.length);
    const averageSeconds = combinations / rate / 2;
    const bits = chars.length * Math.log2(size);
    const isCommon = common.has(password.toLowerCase());
    return { length: chars.length, size, labels, averageSeconds: isCommon ? 0.1 / rate : averageSeconds, bits, isCommon };
  }, [password, scenario]);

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
            <fieldset>
              <legend>攻撃シナリオ</legend>
              <div className="scenarioGrid">
                {scenarios.map((item) => <button key={item.id} className={scenario === item.id ? "scenario active" : "scenario"} onClick={() => setScenario(item.id)} aria-pressed={scenario === item.id}><strong>{item.label}</strong><small>{item.note}</small></button>)}
              </div>
            </fieldset>
          </div>

          <div className="resultPanel" aria-live="polite">
            <p className="resultLabel">平均解読時間の推定</p>
            <div className="resultValue">{password ? formatDuration(estimate.averageSeconds) : "—"}</div>
            <div className="meter"><span style={{ width: `${password ? strength : 0}%` }} /></div>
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
          {scenarios.map((item, index) => {
            const seconds = Math.pow(estimate.size, estimate.length) / item.rate / 2;
            return <article className="attackCard" key={item.id}><span className="cardNo">0{index + 1}</span><p>{item.label}</p><strong>{password ? formatDuration(estimate.isCommon ? .1 / item.rate : seconds) : "—"}</strong><small>{item.rate.toLocaleString("ja-JP")} guesses / sec</small></article>;
          })}
        </div>
        <div className="formula">
          <div><span className="formulaLabel">MODEL</span><code>平均時間 = 文字集合<sup>文字数</sup> ÷ 試行速度 ÷ 2</code></div>
          <p>全候補が同じ確率のランダムな文字列だと仮定した総当たりモデルです。人が作った語句・使い回し・規則的な置換は、辞書攻撃やルール攻撃でもっと早く推測されます。</p>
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
          <div className="sourceCopy"><p>試行速度は説明用の代表値です。実際はハッシュ方式、設定、GPU台数、漏えい状況、攻撃者の辞書によって大幅に変わります。表示値は安全性の保証ではありません。</p><p>高速ハッシュの代表値は、HashcatによるRTX 4090のNTLM実測（約2,719億回/秒）より控えめな1,000億回/秒を採用。低速KDFは方式・設定差が極端なため、比較用の仮定値です。</p></div>
          <ol>
            <li><a href="https://pages.nist.gov/800-63-4/sp800-63b.html" target="_blank" rel="noreferrer"><span>NIST SP 800-63B-4</span><small>長さ、ブロックリスト、レート制限</small></a></li>
            <li><a href="https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html" target="_blank" rel="noreferrer"><span>OWASP Password Storage</span><small>Argon2id・salt・work factor</small></a></li>
            <li><a href="https://hashcat.net/forum/showthread.php?tid=13338" target="_blank" rel="noreferrer"><span>Hashcat RTX 4090 benchmark</span><small>オフライン攻撃の実測速度</small></a></li>
          </ol>
        </div>
      </section>

      <footer><span>CRACK CLOCK</span><p>教育・防御目的の推定ツール / 2026</p><a href="#top">上へ ↑</a></footer>
    </main>
  );
}
