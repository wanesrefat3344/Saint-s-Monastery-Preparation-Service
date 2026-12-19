// src/utils/whatsapp.js

// تنظيف الرقم وتحويله للصيغة الدولية (مصر)
function toIntl(phone) {
  let p = String(phone || '').replace(/\D/g, '')
  if (!p) return ''
  if (p.startsWith('00')) p = p.slice(2) // 0020xxxxxxxxxx -> 20xxxxxxxxxx
  if (p.startsWith('0')) p = '2' + p // 010xxxxxxxx -> 2010xxxxxxxx
  return p
}

// بترجّع رابط واتساب، أو نص فاضي لو مفيش رقم
export function waLink(phone, message = '') {
  const num = toIntl(phone)
  if (!num) return ''
  return `https://wa.me/${num}?text=${encodeURIComponent(message)}`
}

// نص رسالة الافتقاد (عدّله زي ما تحب)
export function followupMessage(name = '') {
  return `سلام ونعمة يا ${name} 🌿\nوحشتنا في الخدمة، إزيك وإزي الأسرة؟ نطمن عليك.`
}