<template>
  <div class="act min-h-screen px-4 sm:px-6 py-6 sm:py-9 pb-24" dir="rtl">
    <div class="max-w-3xl mx-auto">

      <div v-if="loading" class="text-center act-muted py-20 font-semibold">جارٍ التحميل...</div>

      <div v-else-if="!member" class="act-card text-center py-14">
        <p class="act-muted mb-5 font-semibold">المخدوم غير موجود</p>
        <router-link to="/members" class="act-btn-gold">العودة للقائمة</router-link>
      </div>

      <div v-else>
        <!-- الهيرو -->
        <section class="act-hero mb-5">
          <svg viewBox="0 0 200 200" class="absolute -start-16 -bottom-20 w-72 h-72 pointer-events-none" aria-hidden="true">
            <circle cx="100" cy="100" r="96" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
            <circle cx="100" cy="100" r="68" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
            <path fill="rgb(255 255 255 / .06)" d="M92 52h16v40h40v16h-40v40H92v-40H52V92h40z" />
          </svg>

          <div class="relative p-6 sm:p-9">
            <div class="flex items-center gap-2 flex-wrap">
              <button @click="goBack" class="act-pill hover:bg-white/20 transition-colors">
                <svg viewBox="0 0 24 24" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
                رجوع
              </button>
              <router-link to="/" class="act-pill hover:bg-white/20 transition-colors">الرئيسية</router-link>
            </div>

            <div class="mt-5 flex items-center gap-4 sm:gap-5">
              <span class="act-hero-avatar">{{ (member.full_name || '?').charAt(0) }}</span>
              <div class="min-w-0">
                <h1 class="text-2xl sm:text-4xl font-extrabold leading-tight">{{ member.full_name }}</h1>
                <p class="mt-1.5 text-sm" style="color: rgb(255 255 255 / .78)">مسجّل في: {{ formatDate(member.created_at) }}</p>
                <div class="mt-3 flex items-center gap-2 flex-wrap">
                  <span v-if="member.grade" class="act-hero-tag">{{ member.grade }}</span>
                  <span v-if="member.group_name" class="act-hero-tag">{{ member.group_name }}</span>
                </div>
              </div>
            </div>

            <div class="mt-6 flex items-center gap-2.5 flex-wrap">
              <router-link :to="`/members/${member.id}/card`" class="act-btn-gold">
                <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M7 10h4M7 14h6" /></svg>
                البطاقة
              </router-link>
              <router-link :to="`/members/${member.id}/edit`" class="act-btn-glass">
                <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
                تعديل
              </router-link>
            </div>
          </div>
        </section>

        <!-- بيانات المخدوم -->
        <section class="act-card act-person t-lapis mb-4">
          <h2 class="act-h">بيانات المخدوم</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Info label="الاسم رباعي" :value="member.full_name" />
            <Info label="تاريخ الميلاد" :value="formatDate(member.birth_date)" />
            <Info label="النوع" :value="member.gender === 'male' ? 'ذكر' : 'أنثى'" />
            <Info label="الصف الدراسي" :value="member.grade" />
            <Info label="الخادم المسؤول" :value="member.servant_name || '—'" />
            <Info label="المجموعة" :value="member.group_name || '—'" />
            <div class="act-tile">
              <p class="act-muted text-[11px] font-semibold mb-1">رقم هاتف المخدوم</p>
              <div v-if="member.member_phone" class="flex items-center gap-2 flex-wrap">
                <span class="font-extrabold tabular-nums" dir="ltr">{{ member.member_phone }}</span>
                <a :href="`tel:${cleanPhone(member.member_phone)}`" class="act-act t-lapis">اتصال</a>
              </div>
              <p v-else class="font-extrabold">—</p>
            </div>
            <Info label="العنوان" :value="member.address || '—'" class="md:col-span-2" />
          </div>
        </section>

        <!-- بيانات ولي الأمر -->
        <section class="act-card act-person t-saffron mb-4">
          <h2 class="act-h">بيانات ولي الأمر</h2>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Info label="اسم ولي الأمر" :value="member.parent_name || '—'" />
            <Info label="صلة القرابة" :value="member.relation || '—'" />
            <div class="act-tile">
              <p class="act-muted text-[11px] font-semibold mb-1">رقم ولي الأمر</p>
              <div v-if="member.parent_phone" class="flex items-center gap-2 flex-wrap">
                <span class="font-extrabold tabular-nums" dir="ltr">{{ member.parent_phone }}</span>
                <a :href="`tel:${cleanPhone(member.parent_phone)}`" class="act-act t-lapis">اتصال</a>
                <a :href="`https://wa.me/${waPhone(member.parent_phone)}`" target="_blank" rel="noopener" class="act-act t-aqua">واتساب</a>
              </div>
              <p v-else class="font-extrabold">—</p>
            </div>
            <Info label="رقم بديل" :value="member.alt_phone || '—'" dir="ltr" />
          </div>
        </section>

        <div v-if="user.role === 'admin'" class="flex justify-end">
          <button @click="remove" class="act-act t-coral !px-5 !py-2.5">حذف المخدوم</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../api/client'

const Info = {
  props: ['label', 'value', 'dir'],
  template: `
    <div class="act-tile">
      <p class="act-muted text-[11px] font-semibold mb-1">{{ label }}</p>
      <p class="font-extrabold" :dir="dir || undefined">{{ value }}</p>
    </div>
  `,
}

const route = useRoute()
const router = useRouter()
const user = JSON.parse(localStorage.getItem('user') || '{}')
const member = ref(null)
const loading = ref(true)

function formatDate(d) {
  if (!d) return '—'
  try {
    return new Date(d).toLocaleDateString('ar-EG', { year: 'numeric', month: 'long', day: 'numeric' })
  } catch { return d }
}

function cleanPhone(phone) {
  return String(phone || '').replace(/\D/g, '')
}

function waPhone(phone) {
  const digits = cleanPhone(phone)
  if (digits.startsWith('20')) return digits
  if (digits.startsWith('0')) return '20' + digits.slice(1)
  return digits
}

function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/members')
}

async function load() {
  try {
    const { data } = await api.get(`/members/${route.params.id}`)
    member.value = data
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

async function remove() {
  if (!confirm('متأكد من حذف المخدوم؟')) return
  try {
    await api.delete(`/members/${route.params.id}`)
    router.push('/members')
  } catch (e) {
    alert(e.response?.data?.message || 'فشل الحذف')
  }
}

onMounted(load)
</script>

<style>
/* نفس هوية الداشبورد: حبر + لازورد + زعفران + أكوا + مرجاني */
.act {
  --hero: 11 27 58; --lapis: 47 91 255; --aqua: 14 165 146; --saffron: 232 163 23; --coral: 226 85 88;
  --page: 243 246 252; --card: 255 255 255; --line: 228 233 243; --text: 14 27 51; --muted: 99 112 140;
  background: rgb(var(--page)); color: rgb(var(--text));
}
:is(.dark, [data-theme='dark']) .act {
  --hero: 20 36 84; --lapis: 125 154 255; --aqua: 45 212 191; --saffron: 251 191 36; --coral: 255 120 120;
  --page: 8 14 30; --card: 15 25 50; --line: 33 47 84; --text: 232 238 251; --muted: 142 158 192;
}
.act .t-lapis { --tone: var(--lapis); }
.act .t-aqua { --tone: var(--aqua); }
.act .t-saffron { --tone: var(--saffron); }
.act .t-coral { --tone: var(--coral); }
.act .t-muted { --tone: var(--muted); }
.act .act-muted { color: rgb(var(--muted)); }

/* الهيرو */
.act .act-hero {
  position: relative; overflow: hidden; border-radius: 2rem; color: #fff;
  background:
    radial-gradient(55% 90% at 100% 0%, rgb(47 91 255 / 0.5), transparent 62%),
    radial-gradient(50% 80% at 0% 100%, rgb(20 184 166 / 0.32), transparent 62%),
    rgb(var(--hero));
}
.act .act-pill { display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.35rem 0.9rem; border-radius: 99px; font-size: 0.75rem; font-weight: 700; background: rgb(255 255 255 / 0.12); border: 1px solid rgb(255 255 255 / 0.18); color: #fff; }
.act .act-hero-avatar { width: 4.5rem; height: 4.5rem; border-radius: 1.5rem; display: grid; place-items: center; flex-shrink: 0; font-size: 2rem; font-weight: 800; background: rgb(255 255 255 / 0.14); border: 1px solid rgb(255 255 255 / 0.25); backdrop-filter: blur(8px); }
.act .act-hero-tag { padding: 0.2rem 0.75rem; border-radius: 99px; font-size: 0.72rem; font-weight: 800; background: rgb(255 255 255 / 0.14); border: 1px solid rgb(255 255 255 / 0.2); }
.act .act-btn-gold { display: inline-flex; align-items: center; gap: 0.5rem; border-radius: 1rem; padding: 0.8rem 1.5rem; font-size: 0.875rem; font-weight: 800; background: rgb(var(--saffron)); color: #231703; box-shadow: 0 10px 24px -10px rgb(245 176 36 / 0.7); transition: transform 0.15s; }
.act .act-btn-gold:hover { transform: translateY(-2px); }
.act .act-btn-glass { display: inline-flex; align-items: center; gap: 0.5rem; border-radius: 1rem; padding: 0.8rem 1.3rem; font-size: 0.875rem; font-weight: 800; background: rgb(255 255 255 / 0.12); border: 1px solid rgb(255 255 255 / 0.22); color: #fff; transition: background 0.15s, transform 0.15s; }
.act .act-btn-glass:hover { background: rgb(255 255 255 / 0.22); transform: translateY(-2px); }

/* الكروت */
.act .act-card { background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.5rem; padding: 1.1rem; }
.act .act-person { position: relative; overflow: hidden; padding: 1.25rem; }
.act .act-person::before { content: ''; position: absolute; inset-block: 0; inset-inline-start: 0; width: 4px; background: rgb(var(--tone)); }
.act .act-h { display: flex; align-items: center; gap: 0.5rem; margin-bottom: 1rem; font-size: 1.05rem; font-weight: 800; }
.act .act-h::before { content: ''; width: 0.55rem; height: 0.55rem; border-radius: 99px; background: rgb(var(--tone)); }
.act .act-tile { border-radius: 1rem; padding: 0.7rem 0.9rem; background: rgb(var(--page)); border: 1px solid rgb(var(--line)); }
.act .act-act { display: inline-flex; align-items: center; padding: 0.3rem 0.8rem; border-radius: 0.75rem; font-size: 0.72rem; font-weight: 800; background: rgb(var(--tone) / 0.12); color: rgb(var(--tone)); transition: all 0.15s; }
.act .act-act:hover { background: rgb(var(--tone)); color: #fff; }

.act a:focus-visible, .act button:focus-visible { outline: 2px solid rgb(var(--lapis)); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .act * { transition: none !important; } }
</style>