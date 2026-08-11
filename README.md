# Crack Clock

パスワードの総当たり推定時間を、攻撃シナリオ別に可視化する教育用Webサイトです。

## 特徴

- Intel CPU、RTX 4090、8 GPUリグ、Frontier規模の理論値を比較
- NTLM、SHA-256、bcrypt、Argon2idを切り替えて計算
- 入力はブラウザ内だけで計算し、送信・保存しない
- NIST、OWASP、Hashcatベンチマークに基づく前提と限界を明示
- スマートフォン対応

## 計算モデル

`平均時間 = 文字集合の大きさ ^ 文字数 / 1秒あたりの試行数 / 2`

このモデルは、すべての候補が同確率のランダム文字列であると仮定します。人が作ったパスワードは辞書攻撃やルール攻撃により、表示より早く推測される場合があります。

## ローカル実行

```bash
npm install
npm run dev
```

GitHub Pages向けビルドは `npm run build:pages` です。

## Sources

- [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html)
- [OWASP Password Storage Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html)
- [Hashcat RTX 4090 benchmark](https://hashcat.net/forum/showthread.php?tid=13338)

教育・防御目的の推定ツールであり、安全性を保証するものではありません。
