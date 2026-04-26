import crypto from 'crypto';

const SMS_API_URL = 'http://api.smsbao.com/sms';

export async function sendSms(phone: string, content: string) {
  const user = process.env.SMS_USER;
  const password = process.env.SMS_PASSWORD;

  if (!user || !password) {
    console.warn('SMS_USER or SMS_PASSWORD not configured');
    return { success: false, message: 'SMS configuration missing' };
  }

  // 密码 MD5 加密
  const pass = crypto.createHash('md5').update(password).digest('hex');
  
  const params = new URLSearchParams({
    u: user,
    p: pass,
    m: phone,
    c: content
  });

  // smsbao 似乎是用 GET 请求，且直接拼接到 URL
  const url = `${SMS_API_URL}?${params.toString()}`;

  try {
    const res = await fetch(url, { method: 'GET' });
    const result = await res.text();
    
    return handleSmsResult(result);
  } catch (error) {
    console.error('Send SMS error:', error);
    return { success: false, message: error instanceof Error ? error.message : 'Unknown error' };
  }
}

function handleSmsResult(result: string) {
  switch(result) {
    case '0':
        return { success: true, message: '短信发送成功' }
    case '-1':
        return { success: false, message: '参数不全' }
    case '-2':
        return { success: false, message: '服务器空间不支持' }
    case '30':
        return { success: false, message: '密码错误' }
    case '40':
        return { success: false, message: '账户不存在' }
    case '41':
        return { success: false, message: '余额不足' }
    case '42':
        return { success: false, message: '账户已过期' }
    case '43':
        return { success: false, message: 'IP地址限制' }
    case '50':
        return { success: false, message: '内容含有敏感字' }
    default:
        return { success: false, message: `未知结果: ${result}` }
  }
}

