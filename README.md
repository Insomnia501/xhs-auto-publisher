# 小红书自动发布工具

基于 Playwright 的小红书（xiaohongshu）自动发布工具，支持图文笔记的自动化发布。

## 功能特点

- 🚀 **完全自动化** - 一键发布图文笔记
- 🍪 **智能登录** - 自动Cookie管理，支持长期免登录
- 🔄 **登录检测** - 智能判断登录状态，需要时提示手动登录
- ⚙️ **灵活配置** - 可自定义图片、标题、内容等所有参数
- 🖥️ **可视化操作** - 浏览器界面操作，过程可见
- 📸 **调试截图** - 自动保存操作截图，便于问题排查

## 安装要求

- Node.js 16+ 
- TypeScript
- Playwright（会自动安装 Chromium 浏览器）

## 快速开始

### 1. 克隆项目

```bash
git clone <your-repo-url>
cd xiaohongshu-playwright-publisher
```

### 2. 安装依赖

```bash
npm install
# 或者
yarn install
```

### 3. 安装 Playwright 浏览器

```bash
npx playwright install chromium
```

### 4. 配置发布内容

⚠️ **重要：你需要配置自己的发布内容**

修改 `config.ts` 文件中的以下内容：

```typescript
// 在 config.ts 中修改 defaultConfig
export const defaultConfig: Config = {
  // ⚠️ 用户需要修改以下内容 ⚠️
  imagePath: './images/my-image.png', // 替换为你的图片路径
  title: '我的笔记标题',              // 替换为你的标题
  content: `我的笔记内容...           // 替换为你的内容
  
可以包含：
• 多行文本
• Emoji 表情 
• 话题标签

#我的话题 #分享`,
  
  // ... 其他配置保持默认即可
};
```

### 5. 运行脚本

```bash
npm run start
# 或者
npx tsx complete-auto-publish.ts
```

## 使用流程

1. **首次运行** - 脚本会打开浏览器并跳转到小红书创作者平台
2. **登录处理** - 如果需要登录，请在浏览器中手动完成登录（输入手机号、验证码等）
3. **自动发布** - 登录完成后，脚本会自动完成以下步骤：
   - 点击"发布图文笔记"
   - 上传指定图片
   - 填写标题和内容
   - 点击发布
4. **完成** - 浏览器会保持打开一段时间供你查看结果

## 配置选项

### 必需配置

| 参数 | 类型 | 说明 |
|------|------|------|
| `imagePath` | string | 要发布的图片路径 |
| `title` | string | 笔记标题 |
| `content` | string | 笔记内容 |

### 可选配置

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `cookiePath` | string | `./xhs-cookies-persistent.json` | Cookie保存路径 |
| `browser.headless` | boolean | `false` | 是否无界面运行 |
| `browser.windowWidth` | number | `1280` | 浏览器窗口宽度 |
| `browser.windowHeight` | number | `720` | 浏览器窗口高度 |
| `timeouts.pageLoad` | number | `8000` | 页面加载等待时间（毫秒） |
| `timeouts.elementLoad` | number | `5000` | 元素加载等待时间（毫秒） |
| `timeouts.imageUpload` | number | `12000` | 图片上传等待时间（毫秒） |
| `timeouts.contentSave` | number | `3000` | 内容保存等待时间（毫秒） |
| `timeouts.publish` | number | `8000` | 发布处理等待时间（毫秒） |
| `timeouts.browserKeepOpen` | number | `60000` | 浏览器保持打开时间（毫秒） |

## 文件结构

```
├── complete-auto-publish.ts    # 主要发布脚本
├── config.ts                   # 配置文件（需要用户自定义）
├── package.json               # 项目依赖
├── tsconfig.json             # TypeScript 配置
├── .gitignore                # Git 忽略文件
└── README.md                 # 项目文档
```

## 故障排除

### 常见问题

1. **配置错误**
   ```bash
   ❌ 错误: 请在配置文件中设置 imagePath（图片路径）
   ```
   - 解决：修改 `config.ts` 中的 `imagePath`、`title`、`content` 参数

2. **无法找到图片文件**
   - 检查 `imagePath` 路径是否正确
   - 确保图片文件存在且可读

3. **登录失败**
   - 手动在浏览器中完成登录
   - 确保网络连接正常
   - 可能需要输入验证码

4. **发布失败**
   - 检查网络连接
   - 确认小红书平台没有限制
   - 查看生成的截图文件了解具体情况

### 调试信息

脚本运行时会生成以下截图文件帮助调试：

- `login-status-check.png` - 登录状态检查截图
- `step0-ready.png` - 准备状态截图
- `step1-clicked-imagetext.png` - 点击发布图文笔记后截图
- `step2-image-uploaded.png` - 图片上传后截图
- `step3-content-filled.png` - 内容填写后截图
- `step4-final-result.png` - 最终结果截图

## 注意事项

1. **使用规范** - 请遵守小红书平台的使用条款和社区规范
2. **内容质量** - 确保发布的内容原创且有价值
3. **频率控制** - 避免过度频繁的自动发布，可能触发平台限制
4. **账号安全** - Cookie文件包含登录信息，请妥善保管
5. **法律责任** - 使用本工具时请遵守相关法律法规

## 高级用法

### 自定义配置

在调用函数时直接传入配置：

```typescript
completeAutoPublish({
  imagePath: './my-images/photo1.jpg',
  title: '今天的美食分享',
  content: '分享一道超级好吃的家常菜...',
  browser: { headless: true } // 无界面模式
});
```

### 批量发布

可以修改脚本实现批量发布：

```typescript
const posts = [
  { imagePath: './img1.jpg', title: '标题1', content: '内容1' },
  { imagePath: './img2.jpg', title: '标题2', content: '内容2' },
];

for (const post of posts) {
  await completeAutoPublish(post);
  await new Promise(resolve => setTimeout(resolve, 30000)); // 间隔30秒
}
```

## 开发

### 编译

```bash
npm run build
```

### 开发模式

```bash
npm run dev
```

## 许可证

MIT License - 详见 LICENSE 文件

## 贡献

欢迎提交 Issue 和 Pull Request！

## 免责声明

本工具仅供学习和个人使用。使用本工具时：

1. 请遵守小红书平台的服务条款
2. 请确保发布内容的合法性和原创性
3. 请合理使用，避免对平台造成负担
4. 使用者需自行承担使用风险

作者不对使用本工具造成的任何后果负责。