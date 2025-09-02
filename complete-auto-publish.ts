import { chromium } from 'playwright';
import { writeFileSync, readFileSync, existsSync } from 'fs';
import { Config, defaultConfig } from './config';

async function completeAutoPublish(userConfig: Partial<Config> = {}) {
  console.log('🎯 完整自动发布流程（无需用户等待输入）');
  
  // 合并用户配置和默认配置
  const config: Config = { ...defaultConfig, ...userConfig };
  
  // 检查必要的用户配置
  if (!config.imagePath) {
    console.error('❌ 错误: 请在配置文件中设置 imagePath（图片路径）');
    console.error('💡 示例: 修改 config.ts 中的 imagePath: "./images/my-image.png"');
    return;
  }
  
  if (!config.title) {
    console.error('❌ 错误: 请在配置文件中设置 title（笔记标题）');
    console.error('💡 示例: 修改 config.ts 中的 title: "我的笔记标题"');
    return;
  }
  
  if (!config.content) {
    console.error('❌ 错误: 请在配置文件中设置 content（笔记内容）');
    console.error('💡 示例: 修改 config.ts 中的 content: "这是我的笔记内容..."');
    return;
  }
  
  console.log('📋 当前配置:');
  console.log(`  - 图片路径: ${config.imagePath}`);
  console.log(`  - 标题: ${config.title}`);
  console.log(`  - 内容长度: ${config.content.length} 字符`);
  
  let browser = null;
  
  try {
    browser = await chromium.launch({
      headless: config.browser.headless,
      args: [`--window-size=${config.browser.windowWidth},${config.browser.windowHeight}`]
    });

    const context = await browser.newContext({
      viewport: { width: config.browser.windowWidth, height: config.browser.windowHeight }
    });

    // 加载Cookie
    if (existsSync(config.cookiePath)) {
      const cookies = JSON.parse(readFileSync(config.cookiePath, 'utf-8'));
      await context.addCookies(cookies);
      console.log(`📦 已加载 ${cookies.length} 个Cookie`);
    }

    const page = await context.newPage();
    
    // 步骤0：访问并确保登录状态
    console.log('🌐 访问创作者首页...');
    await page.goto('https://creator.xiaohongshu.com/new/home');
    await page.waitForLoadState('domcontentloaded');
    console.log('⏳ 等待页面完全加载...');
    await page.waitForTimeout(config.timeouts.pageLoad);
    
    // 自动处理登录
    const loginButton = await page.$('text=登录');
    if (loginButton && await loginButton.isVisible()) {
      console.log('🔐 检测到需要登录，自动点击登录按钮...');
      await loginButton.click();
      console.log('⏳ 等待登录响应...');
      await page.waitForTimeout(config.timeouts.elementLoad);
      
      // 判断登录情况
      console.log('🔍 判断登录状态...');
      
      // 截图当前状态用于判断
      await page.screenshot({ path: 'login-status-check.png', fullPage: true });
      console.log('📸 登录状态判断截图: login-status-check.png');
      
      // 检查是否需要手动输入验证码（查找手机号输入框、验证码输入框等）
      // 更精确的检测逻辑
      const phoneInput = await page.$('input[placeholder*="手机号"]');
      const codeInput = await page.$('input[placeholder*="验证码"]');
      const sendCodeBtn = await page.$('text=发送验证码') || await page.$('button:has-text("发送验证码")');
      const loginForm = await page.$('.login-form');
      const smsLogin = await page.$('text=短信登录');
      const telInput = await page.$('input[type="tel"]');
      const getCodeBtn = await page.$('text=获取验证码') || await page.$('button:has-text("获取验证码")');
      
      const needManualLogin = phoneInput || codeInput || sendCodeBtn || loginForm || 
                              smsLogin || telInput || getCodeBtn;
      
      // 调试信息
      console.log('🔍 登录检测详情:');
      console.log(`  - 手机号输入框: ${phoneInput ? '✅' : '❌'}`);
      console.log(`  - 验证码输入框: ${codeInput ? '✅' : '❌'}`);
      console.log(`  - 发送验证码按钮: ${sendCodeBtn ? '✅' : '❌'}`);
      console.log(`  - 登录表单: ${loginForm ? '✅' : '❌'}`);
      console.log(`  - 短信登录文字: ${smsLogin ? '✅' : '❌'}`);
      console.log(`  - 电话输入框: ${telInput ? '✅' : '❌'}`);
      console.log(`  - 获取验证码按钮: ${getCodeBtn ? '✅' : '❌'}`);
      
      if (needManualLogin) {
        // 情况2: 需要手动登录
        console.log('⚠️ 情况2: 检测到需要手动登录（验证码界面）');
        console.log('📋 请在浏览器中手动完成登录（输入手机号、验证码等），完成后按任意键继续...');
        
        // 等待用户手动登录
        await new Promise<void>((resolve) => {
          process.stdin.resume();
          process.stdin.once('data', () => {
            process.stdin.pause();
            resolve();
          });
        });
        
        console.log('✅ 用户确认登录完成');
        
        // 保存登录后的Cookie
        const newCookies = await context.cookies();
        const filteredCookies = newCookies.filter(cookie => 
          cookie.domain.includes('xiaohongshu.com')
        );
        writeFileSync(cookiePath, JSON.stringify(filteredCookies, null, 2));
        console.log(`💾 已保存 ${filteredCookies.length} 个新Cookie`);
        
        // 重新访问创作者首页
        console.log('🔄 重新访问创作者首页...');
        await page.goto('https://creator.xiaohongshu.com/new/home');
        console.log('⏳ 等待创作者首页完全加载...');
        await page.waitForTimeout(6000);
        
      } else {
        // 情况1: Cookie仍有效，自动登录成功
        console.log('✅ 情况1: Cookie仍有效，自动登录成功');
        
        // 等待自动登录完成
        await page.waitForTimeout(config.timeouts.contentSave);
        
        // 保存更新后的Cookie
        const newCookies = await context.cookies();
        const filteredCookies = newCookies.filter(cookie => 
          cookie.domain.includes('xiaohongshu.com')
        );
        writeFileSync(cookiePath, JSON.stringify(filteredCookies, null, 2));
        console.log(`💾 已更新保存 ${filteredCookies.length} 个Cookie`);
        
        // 重新访问创作者首页
        console.log('🔄 重新访问创作者首页...');
        await page.goto('https://creator.xiaohongshu.com/new/home');
        console.log('⏳ 等待创作者首页完全加载...');
        await page.waitForTimeout(6000);
      }
    }
    
    await page.screenshot({ path: 'step0-ready.png', fullPage: true });
    console.log('📸 准备状态截图: step0-ready.png');
    
    // 步骤1：直接点击"发布图文笔记"
    console.log('📝 步骤1: 寻找并点击"发布图文笔记"...');
    console.log('⏳ 等待页面元素完全渲染...');
    await page.waitForTimeout(config.timeouts.elementLoad);
    
    // 直接寻找"发布图文笔记"按钮
    const publishImageTextSelectors = [
      'button:has-text("发布图文笔记")',
      'text=发布图文笔记',
      'div:has-text("发布图文笔记")',
      'a:has-text("发布图文笔记")',
      // 可能的其他变体
      'button:has-text("图文笔记")',
      'text=图文笔记',
      '.publish-imagetext-btn',
      '[data-testid*="publish-image"]'
    ];
    
    let step1Success = false;
    for (const selector of publishImageTextSelectors) {
      try {
        console.log(`🔍 尝试寻找发布图文笔记按钮: ${selector}`);
        const element = await page.$(selector);
        if (element && await element.isVisible()) {
          console.log(`🎯 找到发布图文笔记按钮，准备点击: ${selector}`);
          await element.click();
          console.log(`✅ 已点击"发布图文笔记"按钮，使用选择器: ${selector}`);
          step1Success = true;
          console.log('⏳ 等待进入图片上传界面...');
          await page.waitForTimeout(config.timeouts.pageLoad);
          break;
        }
      } catch (e) {
        console.log(`⚠️ 选择器 ${selector} 不可用`);
        continue;
      }
    }
    
    if (!step1Success) {
      console.log('❌ 未找到"发布图文笔记"按钮');
      await page.screenshot({ path: 'step1-failed.png', fullPage: true });
      console.log('📸 失败截图: step1-failed.png');
      return;
    }
    
    await page.screenshot({ path: 'step1-clicked-imagetext.png', fullPage: true });
    console.log('📸 点击发布图文笔记后截图: step1-clicked-imagetext.png');
    
    // 步骤2：直接上传图片（点击发布图文笔记后应该直接进入上传界面）
    console.log('🖼️ 步骤2: 上传图片...');
    console.log('⏳ 等待图片上传区域加载...');
    await page.waitForTimeout(config.timeouts.elementLoad);
    
    try {
      const fileInput = await page.$('input[type="file"]');
      if (fileInput) {
        console.log('🎯 找到文件输入框，开始上传图片...');
        await fileInput.setInputFiles(config.imagePath);
        console.log('✅ 图片上传成功');
        console.log('⏳ 等待图片处理和预览...');
        await page.waitForTimeout(config.timeouts.imageUpload);
      } else {
        // 尝试点击上传按钮
        console.log('🔍 未找到文件输入框，尝试点击上传按钮...');
        const uploadButton = await page.$('button:has-text("上传图片")') || 
                             await page.$('text=上传图片');
        if (uploadButton) {
          console.log('🎯 找到上传按钮，准备点击...');
          await uploadButton.click();
          console.log('⏳ 等待文件选择框出现...');
          await page.waitForTimeout(config.timeouts.contentSave);
          
          const fileInputAfterClick = await page.$('input[type="file"]');
          if (fileInputAfterClick) {
            console.log('🎯 点击后找到文件输入框，开始上传...');
            await fileInputAfterClick.setInputFiles(config.imagePath);
            console.log('✅ 图片上传成功（点击后）');
            console.log('⏳ 等待图片处理和预览...');
            await page.waitForTimeout(config.timeouts.imageUpload);
          }
        } else {
          console.log('❌ 未找到上传按钮或文件输入框');
        }
      }
    } catch (e) {
      console.log('⚠️ 图片上传可能失败:', e);
    }
    
    await page.screenshot({ path: 'step2-image-uploaded.png', fullPage: true });
    console.log('📸 图片上传后截图: step2-image-uploaded.png');
    
    // 步骤3：填写标题和内容
    console.log('📝 步骤3: 填写标题和内容...');
    console.log('⏳ 等待标题和内容输入框加载...');
    await page.waitForTimeout(config.timeouts.elementLoad);
    
    // 使用配置文件中的标题和内容
    const title = config.title;
    const content = config.content;

    // 填写标题
    try {
      console.log('🔍 寻找标题输入框...');
      const titleInput = await page.$('input[placeholder*="标题"]') || 
                         await page.$('input[placeholder*="填写能获得更多赞哦"]') ||
                         await page.$('input[type="text"]');
      
      if (titleInput) {
        console.log('🎯 找到标题输入框，开始填写...');
        await titleInput.click();
        console.log('⏳ 等待输入框激活...');
        await page.waitForTimeout(config.timeouts.contentSave / 3);
        
        // 使用键盘快捷键清空内容
        await titleInput.selectText();
        await titleInput.fill(title);
        console.log('✅ 标题填写成功');
        await page.waitForTimeout(config.timeouts.contentSave);
      } else {
        console.log('❌ 未找到标题输入框');
      }
    } catch (e) {
      console.log('⚠️ 标题填写失败:', e);
    }
    
    // 填写内容
    try {
      console.log('🔍 寻找内容输入框...');
      const contentInput = await page.$('textarea') || 
                          await page.$('div[contenteditable="true"]');
      
      if (contentInput) {
        console.log('🎯 找到内容输入框，开始填写...');
        await contentInput.click();
        console.log('⏳ 等待内容框激活...');
        await page.waitForTimeout(config.timeouts.contentSave / 3);
        
        // 使用键盘快捷键清空内容
        await page.keyboard.press('Control+A'); // 全选
        await contentInput.fill(content);
        console.log('✅ 内容填写成功');
        await page.waitForTimeout(config.timeouts.contentSave);
      } else {
        console.log('❌ 未找到内容输入框');
      }
    } catch (e) {
      console.log('⚠️ 内容填写失败:', e);
    }
    
    await page.screenshot({ path: 'step3-content-filled.png', fullPage: true });
    console.log('📸 内容填写后截图: step3-content-filled.png');
    
    // 步骤4：点击发布
    console.log('🚀 步骤4: 点击发布...');
    console.log('⏳ 等待发布按钮准备就绪...');
    await page.waitForTimeout(config.timeouts.contentSave);
    
    try {
      console.log('🔍 寻找发布按钮...');
      const publishButton = await page.$('button:has-text("发布")') ||
                            await page.$('text=发布');
      
      if (publishButton && await publishButton.isEnabled()) {
        console.log('🎯 找到发布按钮，准备点击...');
        await publishButton.click();
        console.log('✅ 已点击发布按钮');
        console.log('⏳ 等待发布处理...');
        await page.waitForTimeout(config.timeouts.publish);
        
        // 检查发布结果
        console.log('🔍 检查发布结果...');
        const successMsg = await page.$('text=发布成功');
        if (successMsg) {
          console.log('🎉 发布成功！');
        } else {
          console.log('⏳ 发布可能需要更多时间，继续等待...');
          await page.waitForTimeout(config.timeouts.elementLoad);
        }
      } else {
        console.log('❌ 未找到可用的发布按钮');
      }
    } catch (e) {
      console.log('⚠️ 发布按钮点击可能失败:', e);
    }
    
    await page.screenshot({ path: 'step4-final-result.png', fullPage: true });
    console.log('📸 最终结果截图: step4-final-result.png');
    
    console.log('');
    console.log('🎉 完整自动发布流程执行完成！');
    console.log('💡 请检查以下截图了解执行情况：');
    console.log('   - step0-ready.png (准备状态)');
    console.log('   - step1-clicked-imagetext.png (点击发布图文笔记后)');  
    console.log('   - step2-image-uploaded.png (图片上传后)');
    console.log('   - step3-content-filled.png (内容填写后)');
    console.log('   - step4-final-result.png (最终结果)');
    
    // 保持浏览器打开
    console.log(`⏰ 浏览器保持打开${config.timeouts.browserKeepOpen / 1000}秒供检查结果...`);
    await page.waitForTimeout(config.timeouts.browserKeepOpen);
    
  } catch (error) {
    console.error('❌ 自动发布流程失败:', error);
    await page.screenshot({ path: 'error-final.png', fullPage: true });
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// 主函数执行
// 用户可以在这里自定义配置，或者创建 user-config.ts 文件
completeAutoPublish({
  // 示例：可以在这里覆盖默认配置
  // imagePath: './my-images/my-photo.jpg',
  // title: '我的笔记标题',
  // content: '我的笔记内容...',
  // browser: { headless: true } // 无界面模式
});