<template>
  <div class="min-h-screen bg-page" dir="rtl">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-28 lg:pb-12">

      <!-- الشريط العلوي -->
      <header class="flex items-center justify-between gap-3 mb-6 pe-14 sm:pe-16">
        <p class="text-sm text-navy/55 truncate">{{ todayLabel }}</p>
        <div class="flex items-center gap-2 shrink-0">
          <ThemeToggle />
          <button
            @click="logout"
            class="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm text-navy/60 hover:text-danger hover:bg-danger/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            aria-label="تسجيل الخروج"
          >
            <Icon name="logout" class="w-4 h-4" />
            <span class="hidden sm:inline">خروج</span>
          </button>
        </div>
      </header>

      <!-- التحميل -->
      <div v-if="loading" class="space-y-4 animate-pulse motion-reduce:animate-none">
        <div class="h-56 rounded-[2rem] bg-navy/5"></div>
        <div class="h-28 rounded-3xl bg-navy/5"></div>
        <div class="h-64 rounded-3xl bg-navy/5"></div>
      </div>

      <!-- خطأ -->
      <div v-else-if="error" class="rounded-3xl bg-danger/5 p-10 text-center">
        <div class="mx-auto mb-4 w-14 h-14 rounded-2xl bg-danger/10 text-danger flex items-center justify-center">
          <Icon name="alert" class="w-7 h-7" />
        </div>
        <p class="text-navy font-bold mb-1">مقدرناش نحمّل البيانات</p>
        <p class="text-sm text-navy/60 mb-5">اتأكد من الاتصال بالنت وجرّب تاني.</p>
        <button @click="loadData" class="rounded-xl bg-brand px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity">
          إعادة المحاولة
        </button>
      </div>

      <div v-else>

        <!-- تنبيه فشل جزئي -->
        <div
          v-if="failedRequests.length"
          class="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-danger/10 px-4 py-3 text-sm"
          role="alert"
        >
          <span class="text-navy">تعذّر تحميل: {{ failedRequests.join('، ') }}. بعض الأرقام ممكن تكون ناقصة.</span>
          <button @click="loadData" class="font-semibold text-brand hover:underline">إعادة المحاولة</button>
        </div>

        <!-- الهيرو -->
        <section class="relative overflow-hidden rounded-[2rem] bg-brand text-white mb-5">
          <div class="absolute inset-0 bg-gradient-to-tr from-black/30 via-transparent to-white/20 pointer-events-none"></div>
          <!-- صليب باهت -->
          <svg viewBox="0 0 100 100" class="absolute -start-10 -bottom-16 w-72 h-72 text-white/10 pointer-events-none" aria-hidden="true">
            <path fill="currentColor" d="M42 4h16v34h34v16H58v42H42V54H8V38h34z" />
          </svg>
          <div class="absolute -top-24 -end-16 w-72 h-72 rounded-full bg-white/10 blur-2xl pointer-events-none"></div>

          <div class="relative flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-8 p-6 sm:p-10">
            <div class="min-w-0">
              <span class="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur">{{ greeting }} · {{ roleLabel }}</span>
              <h1 class="mt-4 text-3xl sm:text-5xl font-extrabold leading-tight truncate">أهلاً {{ user?.name || 'بك' }}</h1>
              <p class="mt-3 text-white/80 text-[15px] sm:text-base leading-relaxed max-w-md">{{ heroSentence }}</p>

              <div class="flex flex-wrap items-center gap-2.5 mt-6">
                <router-link
                  to="/attendance"
                  class="inline-flex items-center gap-2 rounded-2xl bg-white text-brand px-6 py-3 text-sm font-extrabold shadow-lg shadow-black/10 hover:scale-[1.02] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <Icon name="check" class="w-4 h-4" />
                  تسجيل الحضور
                </router-link>
                <router-link
                  to="/members/new"
                  class="inline-flex items-center gap-2 rounded-2xl bg-white/15 border border-white/25 text-white px-6 py-3 text-sm font-bold backdrop-blur hover:bg-white/25 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  <Icon name="plus" class="w-4 h-4" />
                  تسجيل مخدوم
                </router-link>
              </div>
            </div>

            <!-- صحة الخدمة -->
            <div class="flex items-center gap-4 self-start sm:self-center rounded-3xl bg-white/12 border border-white/20 backdrop-blur px-5 py-4">
              <div class="relative w-24 h-24 shrink-0">
                <svg viewBox="0 0 100 100" class="w-full h-full -rotate-90" aria-hidden="true">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" stroke-width="9" class="text-white/20" />
                  <circle
                    cx="50" cy="50" r="42" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"
                    class="text-white motion-reduce:!transition-none"
                    :stroke-dasharray="RING_C"
                    :stroke-dashoffset="ringOffset"
                    style="transition: stroke-dashoffset 0.9s ease"
                  />
                </svg>
                <span class="absolute inset-0 flex items-center justify-center text-3xl font-extrabold tabular-nums">{{ healthScore }}</span>
              </div>
              <div>
                <p class="text-sm font-bold">صحة الخدمة</p>
                <p class="text-xs text-white/75 mt-1.5 flex items-center gap-1.5">
                  <span class="w-2 h-2 rounded-full bg-white" :class="healthColor?.dot"></span>
                  {{ healthLabel }}
                </p>
              </div>
            </div>
          </div>
        </section>

        <!-- الإحصائيات (شريط واحد) -->
        <section class="grid grid-cols-2 lg:grid-cols-4 gap-px rounded-3xl overflow-hidden border border-border bg-border mb-5">
          <Stat label="إجمالي المخدومين" :value="members.length" icon="users" />
          <Stat label="حضور الأسبوع" :value="`${attendanceRate}%`" icon="chart" :tone="attendanceRate >= 70 ? 'ok' : 'danger'" :progress="Number(attendanceRate) || 0" />
          <Stat label="غايبين 3 مرات" :value="consecutiveAbsentCount" icon="alert" :tone="consecutiveAbsentCount ? 'danger' : 'muted'" />
          <Stat label="محتاجين افتقاد" :value="needsFollowupCount" icon="phone" :tone="needsFollowupCount ? 'gold' : 'muted'" />
        </section>

        <!-- الانتباه + أعياد الميلاد -->
        <section class="grid grid-cols-1 lg:grid-cols-5 gap-5 mb-10">

          <!-- محتاج انتباهك -->
          <div class="lg:col-span-3 rounded-3xl border border-border bg-card overflow-hidden">
            <div class="flex items-center justify-between gap-3 px-5 sm:px-6 pt-5">
              <h2 class="text-lg font-extrabold text-navy">محتاج انتباهك</h2>
              <router-link
                v-if="needsFollowupCount > 0"
                to="/followups"
                class="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline rounded"
              >
                فتح الافتقاد
                <Icon name="chevron" class="w-4 h-4" />
              </router-link>
            </div>

            <div v-if="alertCount" class="px-5 sm:px-6 mt-4">
              <div class="inline-flex rounded-2xl bg-page p-1 text-sm" role="tablist" aria-label="أقسام الانتباه">
                <button
                  role="tab"
                  :aria-selected="activeTab === 'absent'"
                  @click="tab = 'absent'"
                  class="rounded-xl px-4 py-2 font-semibold transition-colors"
                  :class="activeTab === 'absent' ? 'bg-brand text-white shadow-sm' : 'text-navy/55 hover:text-navy'"
                >
                  غياب متتالي
                  <span class="ms-1 tabular-nums opacity-90">{{ consecutiveAbsentCount }}</span>
                </button>
                <button
                  role="tab"
                  :aria-selected="activeTab === 'followup'"
                  @click="tab = 'followup'"
                  class="rounded-xl px-4 py-2 font-semibold transition-colors"
                  :class="activeTab === 'followup' ? 'bg-brand text-white shadow-sm' : 'text-navy/55 hover:text-navy'"
                >
                  محتاجين افتقاد
                  <span class="ms-1 tabular-nums opacity-90">{{ needsFollowupCount }}</span>
                </button>
              </div>
            </div>

            <div v-if="!alertCount" class="px-6 py-14 text-center">
              <div class="mx-auto mb-3 w-14 h-14 rounded-2xl bg-success/10 text-success flex items-center justify-center">
                <Icon name="check" class="w-7 h-7" />
              </div>
              <p class="font-bold text-navy">كله تمام</p>
              <p class="text-sm text-navy/60 mt-1">مفيش حد محتاج متابعة دلوقتي.</p>
            </div>

            <div v-else-if="!visibleList.length" class="px-6 py-10 text-center text-sm text-navy/60">
              مفيش حد في القايمة دي.
            </div>

            <ul v-else class="px-3 sm:px-4 pt-3 pb-4">
              <li v-for="m in visibleList" :key="m.id">
                <div class="flex items-center gap-3 rounded-2xl px-2 sm:px-3 py-3 hover:bg-page transition-colors">
                  <span
                    class="w-11 h-11 shrink-0 rounded-2xl flex items-center justify-center text-base font-extrabold"
                    :class="activeTab === 'absent' ? 'bg-danger/10 text-danger' : 'bg-gold/15 text-gold'"
                  >{{ nameOf(m).charAt(0) }}</span>
                  <div class="min-w-0 flex-1">
                    <p class="text-sm font-bold text-navy truncate">{{ nameOf(m) }}</p>
                    <p class="text-xs text-navy/55 mt-0.5">{{ metaOf(m) }}</p>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <a
                      v-if="phoneOf(m)"
                      :href="`tel:${phoneOf(m)}`"
                      class="w-10 h-10 inline-flex items-center justify-center rounded-xl bg-brand/10 text-brand hover:bg-brand hover:text-white transition-colors"
                      :aria-label="`اتصال بـ ${nameOf(m)}`"
                      :title="'اتصال'"
                    >
                      <Icon name="phone" class="w-4 h-4" />
                    </a>
                    <a
                      v-if="waOf(m)"
                      :href="waOf(m)"
                      target="_blank"
                      rel="noopener"
                      @click="openLog(m, 'whatsapp')"
                      class="h-10 inline-flex items-center rounded-xl bg-success/10 text-success hover:bg-success hover:text-white px-3.5 text-xs font-bold transition-colors"
                    >واتساب</a>
                    <button
                      @click="openLog(m, 'call')"
                      class="h-10 rounded-xl border border-border px-3.5 text-xs font-bold text-navy/70 hover:border-brand hover:text-brand transition-colors"
                    >سجّل</button>
                  </div>
                </div>
              </li>
            </ul>

            <div v-if="hiddenCount > 0" class="px-5 sm:px-6 pb-5 -mt-1">
              <router-link
                :to="activeTab === 'followup' ? '/followups' : '/attendance-report'"
                class="text-sm font-medium text-navy/60 hover:text-brand transition-colors"
              >
                و {{ hiddenCount }} كمان…
              </router-link>
            </div>
          </div>

          <!-- أعياد الميلاد -->
          <div class="lg:col-span-2 rounded-3xl border border-border bg-card p-5 sm:p-6">
            <div class="flex items-center justify-between gap-2 mb-4">
              <h2 class="text-lg font-extrabold text-navy">أعياد ميلاد {{ currentMonthLabel }}</h2>
              <div class="flex items-center gap-1">
                <button
                  @click="selectedMonth = selectedMonth > 1 ? selectedMonth - 1 : 12"
                  class="rounded-xl p-2 text-navy/50 hover:bg-gold/15 hover:text-gold transition-colors"
                  aria-label="الشهر السابق"
                >
                  <Icon name="chevron" class="w-4 h-4 rotate-180" />
                </button>
                <button
                  @click="selectedMonth = selectedMonth < 12 ? selectedMonth + 1 : 1"
                  class="rounded-xl p-2 text-navy/50 hover:bg-gold/15 hover:text-gold transition-colors"
                  aria-label="الشهر التالي"
                >
                  <Icon name="chevron" class="w-4 h-4" />
                </button>
              </div>
            </div>

            <div v-if="!birthdaysForMonth.length" class="py-10 text-center">
              <span class="text-4xl">🎂</span>
              <p class="text-sm text-navy/60 mt-3">مفيش أعياد ميلاد في الشهر ده.</p>
              <button
                v-if="selectedMonth !== getCurrentMonth()"
                @click="selectedMonth = getCurrentMonth()"
                class="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline"
              >
                <Icon name="refresh" class="w-4 h-4" />
                الرجوع للشهر الحالي
              </button>
            </div>

            <div v-else class="space-y-2.5 max-h-96 overflow-y-auto">
              <BirthdayCard v-for="m in birthdaysForMonth" :key="m.id" :m="m" />
            </div>
          </div>
        </section>

        <!-- كل الأقسام -->
        <section>
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <h2 class="text-xl font-extrabold text-navy">كل الأقسام</h2>
            <label class="relative block sm:w-80">
              <span class="sr-only">ابحث في الأقسام</span>
              <Icon name="search" class="absolute top-1/2 -translate-y-1/2 start-4 w-4 h-4 text-navy/40 pointer-events-none" />
              <input
                v-model="query"
                type="search"
                placeholder="ابحث في الأقسام…"
                class="w-full rounded-2xl border border-border bg-card ps-11 pe-4 py-3 text-sm text-navy placeholder:text-navy/40 focus:outline-none focus:ring-2 focus:ring-brand/40 focus:border-brand/50 transition"
              />
            </label>
          </div>

          <div v-if="!filteredGroups.length" class="rounded-2xl border border-dashed border-border py-12 text-center">
            <p class="text-sm text-navy/60">مفيش قسم بالاسم ده. جرّب كلمة تانية.</p>
          </div>

          <div v-for="group in filteredGroups" :key="group.title" class="mb-7 last:mb-0">
            <h3 class="text-sm font-bold text-navy/55 mb-3 px-1">{{ group.title }}</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <router-link
                v-for="l in group.items"
                :key="l.to"
                :to="l.to"
                class="group relative flex items-center gap-3.5 rounded-2xl border border-border bg-card px-4 py-3.5 hover:border-brand/60 hover:shadow-md hover:shadow-brand/5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
              >
                <span class="w-11 h-11 shrink-0 rounded-xl bg-brand/10 text-brand group-hover:bg-brand group-hover:text-white transition-colors flex items-center justify-center">
                  <Icon :name="l.icon" class="w-5 h-5" />
                </span>
                <span class="min-w-0 flex-1">
                  <span class="block text-sm font-bold text-navy">{{ l.label }}</span>
                  <span class="block text-xs text-navy/55 mt-0.5 truncate">{{ l.desc }}</span>
                </span>
                <span
                  v-if="l.badge"
                  class="min-w-[22px] text-center bg-danger text-white text-[11px] font-bold px-1.5 py-0.5 rounded-full tabular-nums"
                >{{ l.badge }}</span>
              </router-link>
            </div>
          </div>
        </section>
      </div>
    </div>

    <!-- نافذة تسجيل الافتقاد -->
    <div
      v-if="logging"
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      @click.self="logging = null"
    >
      <div class="w-full max-w-md rounded-3xl bg-card p-6 shadow-2xl">
        <h3 class="text-lg font-extrabold text-navy mb-1">تسجيل افتقاد</h3>
        <p class="text-sm text-navy/60 mb-4">{{ nameOf(logging.member) }}</p>

        <div class="grid grid-cols-2 gap-2 mb-4">
          <button
            v-for="r in RESULTS"
            :key="r"
            @click="logForm.result = r"
            class="rounded-xl border px-3 py-3 text-sm font-semibold transition-colors"
            :class="logForm.result === r ? 'border-brand bg-brand text-white' : 'border-border text-navy/70 hover:border-brand/50'"
          >{{ r }}</button>
        </div>

        <input
          v-model="logForm.note"
          maxlength="200"
          placeholder="ملاحظة (اختياري)"
          class="w-full rounded-xl border border-border bg-page px-4 py-3 text-sm text-navy mb-3 focus:outline-none focus:ring-2 focus:ring-brand/40"
        />
        <p v-if="logError" class="text-sm text-danger mb-3">{{ logError }}</p>

        <div class="flex gap-2">
          <button
            @click="saveLog"
            :disabled="saving"
            class="flex-1 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white disabled:opacity-50"
          >{{ saving ? 'بيحفظ…' : 'حفظ' }}</button>
          <button
            @click="logging = null"
            class="rounded-xl border border-border px-5 py-3 text-sm font-semibold text-navy/70"
          >إلغاء</button>
        </div>
      </div>
    </div>

    <!-- شريط التنقل السفلي (موبايل) -->
    <nav
      class="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-border bg-card/90 backdrop-blur-md"
      style="padding-bottom: env(safe-area-inset-bottom, 0px)"
      aria-label="التنقل الرئيسي"
    >
      <ul class="grid grid-cols-4 max-w-md mx-auto">
        <li v-for="n in bottomNav" :key="n.to">
          <router-link
            :to="n.to"
            class="relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition-colors"
            :class="isActive(n.to) ? 'text-brand' : 'text-navy/50'"
          >
            <span
              class="w-14 h-8 rounded-full flex items-center justify-center transition-colors"
              :class="isActive(n.to) ? 'bg-brand/15' : ''"
            >
              <Icon :name="n.icon" class="w-5 h-5" />
            </span>
            {{ n.label }}
            <span
              v-if="n.badge"
              class="absolute top-1.5 end-3 min-w-[16px] text-center bg-danger text-white text-[9px] font-bold px-1 rounded-full"
            >{{ n.badge }}</span>
          </router-link>
        </li>
      </ul>
    </nav>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, h } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import api from '../api/client'
import ThemeToggle from '../composables/ThemeToggle.vue'
import { useCalculations } from '../composables/useCalculations'
import { MAX_DASHBOARD_ROWS, ROLE_LABELS } from '../constants/app'
import BirthdayCard from '../components/BirthdayCard.vue'
import { waLink, followupMessage } from '../utils/whatsapp'
import {
  getBirthdaysForMonth,
  MONTHS_AR,
  getCurrentMonth,
  filterMembersByPermission,
} from '../utils/birthdays'

const ICONS = {
  plus: 'M12 5v14M5 12h14',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  check: 'M20 6 9 17l-5-5',
  chevron: 'm15 18-6-6 6-6',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
  home: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  phone: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z',
  chart: 'M3 3v18h18M7 14l4-4 4 4 5-5',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z',
  trophy: 'M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2z',
  alert: 'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
}

const Icon = {
  props: { name: String },
  setup(props) {
    return () =>
      h('svg', {
        viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
      }, [h('path', { d: ICONS[props.name] || '' })])
  },
}

// خلية إحصائية (جزء من شريط واحد)
const Stat = {
  props: {
    label: String,
    value: [String, Number],
    icon: String,
    tone: { type: String, default: 'default' },
    progress: { type: Number, default: null },
  },
  setup(props) {
    const text = { default: 'text-navy', ok: 'text-success', danger: 'text-danger', gold: 'text-gold', muted: 'text-navy/40' }
    const soft = { default: 'bg-brand/10 text-brand', ok: 'bg-success/10 text-success', danger: 'bg-danger/10 text-danger', gold: 'bg-gold/15 text-gold', muted: 'bg-navy/5 text-navy/40' }
    const bar = { default: 'bg-brand', ok: 'bg-success', danger: 'bg-danger', gold: 'bg-gold', muted: 'bg-navy/30' }
    return () =>
      h('div', { class: 'bg-card p-5 sm:p-6' }, [
        h('div', { class: 'flex items-center justify-between gap-2 mb-4' }, [
          h('p', { class: 'text-xs sm:text-sm font-medium text-navy/60' }, props.label),
          props.icon
            ? h('span', { class: ['w-9 h-9 rounded-xl flex items-center justify-center', soft[props.tone] || soft.default] },
                [h(Icon, { name: props.icon, class: 'w-[18px] h-[18px]' })])
            : null,
        ]),
        h('p', { class: ['text-3xl sm:text-4xl font-extrabold tabular-nums leading-none', text[props.tone] || text.default] }, String(props.value)),
        props.progress !== null
          ? h('div', { class: 'mt-4 h-1.5 rounded-full bg-navy/5 overflow-hidden' }, [
              h('div', {
                class: ['h-full rounded-full', bar[props.tone] || bar.default],
                style: { width: `${Math.min(100, props.progress)}%` },
              }),
            ])
          : null,
      ])
  },
}

const router = useRouter()
const route = useRoute()
const user = JSON.parse(localStorage.getItem('user') || '{}')
const isAdmin = user.role === 'admin'

const members = ref([])
const followupsMap = ref({})
const attendanceData = ref({})
const loading = ref(true)
const error = ref(false)
const failedRequests = ref([])
const tab = ref(null)
const query = ref('')
const selectedMonth = ref(getCurrentMonth())

const RING_C = 2 * Math.PI * 42

const todayLabel = new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' })
const greeting = (() => {
  const hr = new Date().getHours()
  if (hr < 12) return 'صباح الخير'
  if (hr < 18) return 'نهارك سعيد'
  return 'مساء الخير'
})()

const roleLabel = computed(() => (user?.role ? ROLE_LABELS[user.role] || 'خادم' : 'مستخدم'))

const {
  attendanceRate,
  healthScore,
  healthLabel,
  healthColor,
  needsFollowupList,
  needsFollowupCount,
  consecutiveAbsentList,
  consecutiveAbsentCount,
} = useCalculations(members, attendanceData, followupsMap)

const ringOffset = computed(() => {
  const score = Math.max(0, Math.min(100, Number(healthScore?.value ?? healthScore) || 0))
  return RING_C * (1 - score / 100)
})

const heroSentence = computed(() => {
  if (!members.value.length) return 'ابدأ بتسجيل أول مخدوم في الخدمة.'
  if (consecutiveAbsentCount.value > 0) return `فيه ${consecutiveAbsentCount.value} محتاجين اتصال عشان غابوا كتير.`
  if (needsFollowupCount.value > 0) return `فيه ${needsFollowupCount.value} محتاجين افتقاد.`
  return 'كل حاجة ماشية تمام. ربنا يبارك خدمتك.'
})

/* قايمة الانتباه */
const alertCount = computed(() => consecutiveAbsentCount.value + needsFollowupCount.value)
const activeTab = computed(() => {
  if (tab.value) return tab.value
  return consecutiveAbsentCount.value ? 'absent' : 'followup'
})
const fullList = computed(() => {
  if (activeTab.value === 'absent') return consecutiveAbsentList.value
  return [...needsFollowupList.value].sort((a, b) => (b.followupDays ?? Infinity) - (a.followupDays ?? Infinity))
})
const visibleList = computed(() => fullList.value.slice(0, MAX_DASHBOARD_ROWS))
const hiddenCount = computed(() => Math.max(0, fullList.value.length - MAX_DASHBOARD_ROWS))

const nameOf = (m) => m.name || m.full_name || 'بدون اسم'
const phoneOf = (m) => m.parent_phone || m.member_phone || m.phone || m.mobile || ''
const waOf = (m) => waLink(phoneOf(m), followupMessage(nameOf(m)))
const metaOf = (m) => {
  if (activeTab.value === 'absent') return `غاب ${m.consecutiveAbsent} مرات متتالية`
  return m.followupDays === null ? 'لم يتم افتقاده من قبل' : `آخر افتقاد من ${m.followupDays} يوم`
}

/* تسجيل الافتقاد */
const logging = ref(null)
const logForm = ref({ result: 'تم الرد', note: '' })
const logError = ref('')
const saving = ref(false)
const RESULTS = ['تم الرد', 'مردش', 'هيرجع يكلمنا', 'أخرى']

const openLog = (member, method) => {
  logging.value = { member, method }
  logForm.value = { result: 'تم الرد', note: '' }
  logError.value = ''
}

// تاريخ النهارده بتوقيت جهاز المستخدم (مش UTC)
const localToday = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

async function saveLog() {
  saving.value = true
  logError.value = ''
  try {
    const result = logForm.value.note
      ? `${logForm.value.result} - ${logForm.value.note}`
      : logForm.value.result
    await api.post('/followups', {
      member_id: logging.value.member.id,
      date: localToday(),
      method: logging.value.method,
      result,
    })
    logging.value = null
    await loadData()
  } catch (e) {
    logError.value = 'تعذّر الحفظ، جرّب تاني.'
  } finally {
    saving.value = false
  }
}

/* الأقسام */
const linkGroups = computed(() => {
  const groups = [
    {
      title: 'الخدمة',
      items: [
        { to: '/members', label: 'قائمة المخدومين', desc: 'عرض وبحث', icon: 'list' },
        { to: '/followups', label: 'الافتقاد', desc: 'متابعة المحتاجين', icon: 'phone', badge: needsFollowupCount.value || null },
        { to: '/attendance-report', label: 'تقرير الحضور', desc: 'حضور حسب التاريخ', icon: 'chart' },
        { to: '/challenges', label: 'التحديات', desc: 'التحديات المتاحة', icon: 'trophy' },
        { to: '/groups', label: 'المجموعات', desc: 'مجموعاتي', icon: 'users' },
        { to: '/readings', label: 'القراءات', desc: 'قراءات الإنجيل', icon: 'book' },
        { to: '/reports', label: 'التقارير', desc: 'إحصائيات', icon: 'chart' },
        { to: '/servant-attendance', label: 'حضور الخدام', desc: 'تسجيل حضور الخدام', icon: 'check' },
        { to: '/servants-activity', label: 'نشاط الخدام', desc: 'تقرير شامل', icon: 'chart' },
      ],
    },
  ]
  if (isAdmin) {
    groups.push({
      title: 'الإدارة',
      items: [
        { to: '/users', label: 'الحسابات', desc: 'المستخدمين والصلاحيات', icon: 'user' },
        { to: '/servants', label: 'الخدام', desc: 'إدارة الخدام', icon: 'user' },
        { to: '/challenges-approval', label: 'موافقات التحديات', desc: 'طلبات الاشتراك', icon: 'trophy' },
        { to: '/audit-log', label: 'سجل النشاط', desc: 'كل العمليات', icon: 'list' },
        { to: '/settings', label: 'الإعدادات', desc: 'النسخ الاحتياطي والبيانات', icon: 'settings' },
        { to: '/members/cards/all', label: 'تحميل كل البطاقات', desc: 'ZIP فيه بطاقات كل المخدومين', icon: 'list' },
      ],
    })
  }
  return groups
})

const filteredGroups = computed(() => {
  const q = query.value.trim()
  if (!q) return linkGroups.value
  return linkGroups.value
    .map((g) => ({ ...g, items: g.items.filter((l) => l.label.includes(q) || l.desc.includes(q)) }))
    .filter((g) => g.items.length)
})

const bottomNav = computed(() => [
  { to: '/', label: 'الرئيسية', icon: 'home' },
  { to: '/attendance', label: 'الحضور', icon: 'check' },
  { to: '/members', label: 'المخدومين', icon: 'users' },
  { to: '/followups', label: 'الافتقاد', icon: 'phone', badge: needsFollowupCount.value || null },
])
const isActive = (to) => (to === '/' ? route.path === '/' : route.path.startsWith(to))

/* أعياد الميلاد */
const permittedMembers = computed(() => filterMembersByPermission(members.value, user))
const birthdaysForMonth = computed(() => getBirthdaysForMonth(permittedMembers.value, selectedMonth.value))
const currentMonthLabel = computed(() => MONTHS_AR[selectedMonth.value - 1])

function logout() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  router.push({ name: 'login' })
}

const toArray = (d) => (Array.isArray(d) ? d : Array.isArray(d?.data) ? d.data : [])

async function loadData() {
  loading.value = true
  error.value = false
  failedRequests.value = []
  try {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push({ name: 'login' })
      return
    }

    const names = ['المخدومين', 'الافتقاد', 'الحضور']
    const results = await Promise.allSettled([
      api.get('/members'),
      api.get('/followups'),
      api.get('/attendance'),
    ])

    results.forEach((r, i) => {
      if (r.status === 'rejected') {
        failedRequests.value.push(names[i])
        console.error(`[Dashboard] ${names[i]} failed:`, r.reason?.response?.status, r.reason?.response?.data || r.reason)
      }
    })

    if (results[0].status === 'fulfilled') members.value = toArray(results[0].value.data)

    if (results[1].status === 'fulfilled') {
      const fmap = {}
      toArray(results[1].value.data).forEach((f) => {
        if (!fmap[f.member_id]) fmap[f.member_id] = []
        fmap[f.member_id].push(f)
      })
      followupsMap.value = fmap
    }

    if (results[2].status === 'fulfilled') {
      const amap = {}
      toArray(results[2].value.data).forEach((a) => {
        const key = `${String(a.date).slice(0, 10)}_${a.meeting_type}`
        if (!amap[key]) amap[key] = {}
        amap[key][a.member_id] = a.present
      })
      attendanceData.value = amap
    }

    if (results.every((r) => r.status === 'rejected')) error.value = true
  } catch (e) {
    console.error(e)
    error.value = true
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
</script>