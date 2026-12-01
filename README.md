# SenseVoice + Silero VAD 离线语音模型包

SenseVoice Small int8 提供离线语音识别，Silero VAD 检测语音片段。两个模型各有独立的 ZIP、版本和发行版。模型文件取自 sherpa-onnx 的 `asr-models` 发行版。 [上游发行版](https://github.com/k2-fsa/sherpa-onnx/releases/tag/asr-models)

| 文件 | 用途 | 大小（字节） | SHA-256 |
| --- | --- | ---: | --- |
| `model.int8.onnx` | SenseVoice Small int8 识别模型（2024-07-17） | 239233841 | `c71f0ce00bec95b07744e116345e33d8cbbe08cef896382cf907bf4b51a2cd51` |
| `silero_vad.onnx` | Silero VAD 16 kHz 模型 | 643854 | `9e2449e1087496d8d4caba907f23e0bd3f78d91fa552479bb9c23ac09cbb1fd6` |
| `tokens.txt` | SenseVoice 识别词表 | 315894 | `f449eb28dc567533d7fa59be34e2abca8784f771850c78a47fb731a31429a1dc` |
| `LICENSE` | 两个模型的许可证原文与上游来源 | | |

## 打包

使用 Node.js 22 或更高版本。两个 ONNX 文件通过 Git LFS 跟踪，首次从远程克隆后可运行 `git lfs pull` 确认已取得文件内容。

```sh
npm ci
npm run pack
```

`npm run pack` 构建两个包。单独发布其中一个模型时，可以指定包名。

```sh
npm run pack -- sensevoice
npm run pack -- silero-vad
```

脚本使用各模型目录的 `checksums.json` 校验输入文件的大小和 SHA-256。包的版本取自各自的 `models/<模型>/package.json`。ZIP 和该次打包生成的 `.zip.sha256` 都在 `dist/`。

## 发布

GitHub Actions 在首次推送 `main` 后构建并发布下表中的初始版本。之后修改模型时，更新对应目录的文件和 `checksums.json`，运行 `npm run changeset` 并选择该模型。Changesets 创建版本 PR，合并后 GitHub Actions 只打包并发布还没有发行版的模型版本。

| 标签 | ZIP 附件 | ZIP 根目录 |
| --- | --- | --- |
| `sensevoice-v1.0.0` | `sensevoice-v1.0.0.zip` | `model.int8.onnx`、`tokens.txt`、`LICENSE` |
| `silero-vad-v1.0.0` | `silero-vad-v1.0.0.zip` | `silero_vad.onnx`、`LICENSE` |

每条发行版同时上传 ZIP 和对应的 `.zip.sha256`。下载端按各自的标签固定附件地址。发布到其他镜像时，上传 GitHub Actions 构建出的同一个 ZIP，以便各源共用校验值。

版本 PR 依赖 GitHub 仓库的 **Settings → Actions → General → Allow GitHub Actions to create and approve pull requests** 设置。

## 许可证

SenseVoice 模型和词表沿用上游模型包引用的 FunASR 模型开源许可 v1.1，Silero VAD 使用 Silero Team 的 MIT 许可。两个许可证的原文与版权声明均见 [LICENSE](LICENSE)。
