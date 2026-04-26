import crypto from 'crypto';

const ALGORITHM = 'aes-256-cbc';
const ENCODING = 'hex'; // Output encoding
const IV_LENGTH = 16; // AES block size

// 确保 KEY 是 32 字节。这里简单地使用 SHA256 哈希 env 变量或者是默认值
const SECRET_KEY = process.env.PHONE_ENCRYPTION_KEY || 'default-dev-secret-key-change-me';
const KEY_BUFFER = crypto.createHash('sha256').update(String(SECRET_KEY)).digest();

/**
 * 对称加密
 * @param text 明文
 * @returns 密文 (格式: iv:encrypted_content)
 */
export function encrypt(text: string): string {
  if (!text) return text;
  
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, KEY_BUFFER, iv);
  
  let encrypted = cipher.update(text);
  encrypted = Buffer.concat([encrypted, cipher.final()]);
  
  return iv.toString(ENCODING) + ':' + encrypted.toString(ENCODING);
}

/**
 * 解密
 * @param text 密文 (格式: iv:encrypted_content)
 * @returns 明文
 */
export function decrypt(text: string): string {
  if (!text) return text;
  
  try {
    const textParts = text.split(':');
    if (textParts.length < 2) return text; // 不是加密格式，原样返回或抛错
    
    const iv = Buffer.from(textParts.shift()!, ENCODING);
    const encryptedText = Buffer.from(textParts.join(':'), ENCODING);
    
    const decipher = crypto.createDecipheriv(ALGORITHM, KEY_BUFFER, iv);
    
    let decrypted = decipher.update(encryptedText);
    decrypted = Buffer.concat([decrypted, decipher.final()]);
    
    return decrypted.toString();
  } catch (error) {
    console.error('Decryption failed:', error);
    return text; // 解密失败返回原文本或抛出错误
  }
}

