<template>
  <div class="grp min-h-screen" dir="rtl">
    <div class="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-9 pb-24">

      <!-- التحميل -->
      <div v-if="loading" class="space-y-4 animate-pulse motion-reduce:animate-none" aria-busy="true" aria-live="polite">
        <div class="grp-skel h-52 !rounded-[2rem]"></div>
        <div class="grp-skel h-44"></div>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div v-for="i in 4" :key="i" class="grp-skel h-24"></div>
        </div>
        <div class="grp-skel h-64"></div>
        <span class="sr-only">جارٍ التحميل...</span>
      </div>

      <!-- غير موجودة / خطأ -->
      <div v-else-if="!group" class="grp-card p-8 text-center">
        <span class="grp-avatar t-coral mx-auto mb-3 !w-12 !h-12"><Icon name="alert" class="w-5 h-5" /></span>
        <template v-if="notFound">
          <p class="font-extrabold mb-1">المجموعة غير موجودة</p>
          <p class="grp-muted text-sm mb-5">يمكن اتحذفت أو اللينك غلط</p>
        </template>
        <template v-else>
          <p class="font-extrabold mb-1">حصلت مشكلة في التحميل</p>
          <p class="grp-muted text-sm mb-5">{{ loadError }}</p>
        </template>
        <div class="flex justify-center gap-2 flex-wrap">
          <button v-if="!notFound" @click="loadData()" class="grp-btn-solid">إعادة المحاولة</button>
          <router-link to="/groups" class="grp-btn-line">رجوع للمجموعات</router-link>
        </div>
      </div>

      <template v-else>

        <!-- الهيرو -->
        <section class="grp-hero mb-5">
          <svg viewBox="0 0 200 200" class="absolute -start-16 -bottom-20 w-72 h-72 pointer-events-none" aria-hidden="true">
            <circle cx="100" cy="100" r="96" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
            <circle cx="100" cy="100" r="68" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
            <path fill="rgb(255 255 255 / .06)" d="M92 52h16v40h40v16h-40v40H92v-40H52V92h40z" />
          </svg>

          <div class="relative p-6 sm:p-9">
            <div class="flex items-center gap-2 flex-wrap">
              <router-link to="/groups" class="grp-pill hover:bg-white/20 transition-colors">
                <Icon name="arrow-right" class="w-3.5 h-3.5" />
                المجموعات
              </router-link>
              <router-link to="/" class="grp-pill hover:bg-white/20 transition-colors">الرئيسية</router-link>
            </div>

            <p class="mt-5 text-sm" style="color: rgb(255 255 255 / .7)">تفاصيل المجموعة</p>
            <h1 class="mt-1 text-3xl sm:text-5xl font-extrabold leading-tight">{{ group.name }}</h1>
            <p class="mt-3 text-[15px]" style="color: rgb(255 255 255 / .8)">
              {{ group.servant_name || 'بدون خادم' }}<span v-if="group.co_servant_name"> · مساعد: {{ group.co_servant_name }}</span>
            </p>

            <div class="flex items-center gap-2.5 flex-wrap mt-6">
              <router-link :to="`/groups/${group.id}/challenges`" class="grp-btn-gold">
                <Icon name="trophy" class="w-4 h-4" />
                التحديات
              </router-link>

              <button
                v-if="isResponsibleServant && !group.leader_id && !group.leader_pending"
                @click="openNominateLeader"
                class="grp-btn-glass"
              >
                <Icon name="user" class="w-4 h-4" />
                ترشيح ليدر
              </button>

              <span v-else-if="isResponsibleServant && group.leader_pending" class="grp-pill !py-2 !px-4">
                <Icon name="clock" class="w-4 h-4" />
                بانتظار الموافقة: {{ group.leader_pending_name || 'عضو' }}
              </span>

              <span v-else-if="group.leader_id" class="grp-pill !py-2 !px-4">
                <Icon name="trophy" class="w-4 h-4" />
                ليد معتمد: {{ group.leader_name || 'عضو' }}
              </span>
            </div>
          </div>
        </section>

        <!-- نجاح -->
        <transition name="fade">
          <div v-if="successMessage" class="grp-toast" role="status">
            <Icon name="check" class="w-4 h-4" />
            <span>{{ successMessage }}</span>
          </div>
        </transition>

        <!-- الوصف -->
        <section v-if="group.description" class="grp-card p-4 sm:p-5 mb-5">
          <p class="grp-muted text-sm leading-relaxed">{{ group.description }}</p>
        </section>

        <!-- النقاط -->
        <section class="grp-card p-5 sm:p-6 mb-5" :class="'t-' + scoreTone(scoreData.total)" aria-labelledby="score-title">
          <div class="flex items-start justify-between gap-4 mb-4">
            <div class="min-w-0">
              <h2 id="score-title" class="text-lg font-extrabold flex items-center gap-2">
                <span class="grp-chip !w-9 !h-9"><Icon name="trophy" class="w-4 h-4" /></span>
                نقاط المجموعة
              </h2>
              <p class="grp-muted text-xs mt-2">محسوبة من الحضور والافتقاد والتحديات</p>
            </div>
            <div class="text-start shrink-0">
              <p class="grp-num text-5xl font-extrabold tabular-nums leading-none">{{ scoreData.total }}</p>
              <p class="grp-num text-xs font-bold mt-2 inline-flex items-center gap-1.5">
                <i class="grp-dot"></i>
                {{ scoreLevelLabel(scoreData.total) }}
              </p>
            </div>
          </div>

          <ul v-if="scoreData.breakdown.length > 0" class="grp-divide">
            <li v-for="(b, i) in scoreData.breakdown" :key="i" class="flex items-center justify-between py-3 text-sm gap-3">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="text-base shrink-0">{{ b.icon }}</span>
                <span class="truncate font-semibold">{{ b.label }}</span>
              </div>
              <span class="grp-pill-soft shrink-0 tabular-nums" :class="b.points >= 0 ? 't-aqua' : 't-coral'">
                {{ b.points > 0 ? '+' : '' }}{{ b.points }}
              </span>
            </li>
          </ul>

          <div v-else class="text-center py-6">
            <span class="grp-avatar t-muted mx-auto mb-2 !w-10 !h-10"><Icon name="chart" class="w-5 h-5" /></span>
            <p class="grp-muted text-sm">مفيش معايير متاحة لحساب النقاط لسه</p>
          </div>
        </section>

        <!-- الإحصائيات -->
        <section class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5" aria-label="إحصائيات">
          <Stat
            label="نسبة الحضور"
            :value="attendanceRate === null ? '—' : `${attendanceRate}%`"
            :tone="attendanceRate === null ? 'muted' : attendanceRate >= 70 ? 'ok' : 'danger'"
            :hint="`آخر ${ATTENDANCE_WINDOW_MEETINGS} اجتماعات`"
          />
          <Stat
            label="محتاجين افتقاد"
            :value="needsFollowupCount"
            :tone="needsFollowupCount ? 'gold' : 'muted'"
            :hint="`ما اتفتقدوش من ${FOLLOWUP_THRESHOLD_DAYS_CALC} يوم`"
          />
          <Stat label="متوسط الخطر" :value="avgRisk" :tone="avgRisk >= 50 ? 'danger' : 'ok'" hint="من 100" />
          <Stat
            label="غياب متتالي"
            :value="consecutiveAbsent.length"
            :tone="consecutiveAbsent.length ? 'danger' : 'muted'"
            :hint="`${CONSECUTIVE_ABSENT_THRESHOLD_CALC} مرات ورا بعض أو أكتر`"
          />
        </section>

        <!-- الأعضاء -->
        <section class="grp-card overflow-hidden" aria-labelledby="members-title">
          <div class="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-6 pt-5 pb-4 grp-bottom-line">
            <h2 id="members-title" class="text-lg font-extrabold flex items-center gap-2">
              الأعضاء
              <span class="grp-count">{{ members.length }}</span>
            </h2>

            <div class="flex items-center gap-2 flex-wrap">
              <div v-if="members.length > 1" class="grp-tabs" role="group" aria-label="ترتيب الأعضاء">
                <button
                  v-for="o in sortOptions"
                  :key="o.value"
                  type="button"
                  @click="sortBy = o.value"
                  class="grp-tab"
                  :class="{ on: sortBy === o.value }"
                  :aria-pressed="sortBy === o.value"
                >{{ o.label }}</button>
              </div>

              <button type="button" @click="openAdd" class="grp-btn-solid !py-2.5">
                <Icon name="plus" class="w-4 h-4" />
                إضافة أعضاء
              </button>
            </div>
          </div>

          <div v-if="members.length === 0" class="px-5 sm:px-6 py-12 text-center">
            <span class="grp-avatar t-muted mx-auto mb-3 !w-12 !h-12"><Icon name="users" class="w-5 h-5" /></span>
            <p class="grp-muted text-sm mb-4">مفيش أعضاء في المجموعة دي لسه</p>
            <button type="button" @click="openAdd" class="grp-btn-solid">
              <Icon name="plus" class="w-4 h-4" />
              أضف من المخدومين بدون مجموعة
            </button>
          </div>

          <ul v-else class="grp-divide">
            <li v-for="r in memberRows" :key="r.id" class="flex items-center gap-3.5 px-5 sm:px-6 py-3.5 grp-row">
              <span class="grp-avatar t-lapis">{{ r.full_name.charAt(0) }}</span>

              <div class="min-w-0 flex-1">
                <router-link :to="`/members/${r.id}`" class="text-sm font-extrabold truncate block hover:underline">
                  {{ r.full_name }}
                </router-link>
                <p class="grp-muted text-xs truncate mt-0.5">
                  {{ r.grade || '—' }}<span v-if="r.address"> • {{ r.address }}</span><span v-if="r.servant_name"> • {{ r.servant_name }}</span>
                </p>

                <div class="flex flex-wrap gap-1.5 mt-2">
                  <span class="grp-pill-soft" :class="rateTone(r.rate)">
                    {{ r.rate === null ? 'مفيش حضور مسجّل' : `${r.rate}% حضور` }}
                  </span>
                  <span v-if="r.streak >= 2" class="grp-pill-soft t-coral">غايب {{ r.streak }} ورا بعض</span>
                  <span v-if="r.needsFollowup" class="grp-pill-soft t-saffron">
                    {{ r.followupDays === null ? 'ما اتفتقدش' : `آخر افتقاد من ${r.followupDays} يوم` }}
                  </span>
                  <span v-else class="grp-pill-soft t-muted">افتُقد من {{ r.followupDays }} يوم</span>
                </div>
              </div>

              <div class="shrink-0 text-center grp-risk" :class="riskTone(r.risk)" title="درجة الخطر">
                <p class="grp-num text-xl font-extrabold tabular-nums leading-none">{{ r.risk }}</p>
                <p class="grp-muted text-[10px] mt-1 font-semibold">خطر</p>
              </div>
            </li>
          </ul>
        </section>

        <!-- خدام المجموعة -->
        <section v-if="groupServants.length > 0" class="grp-card overflow-hidden mt-5" aria-labelledby="servants-title">
          <div class="flex items-center justify-between gap-3 px-5 pt-5 pb-4 grp-bottom-line">
            <h2 id="servants-title" class="text-lg font-extrabold flex items-center gap-2">
              خدام المجموعة
              <span class="grp-count">{{ groupServants.length }}</span>
            </h2>
            <button v-if="user.role === 'admin'" @click="showServantsModal = true" class="grp-btn-solid !py-2.5">
              <Icon name="plus" class="w-4 h-4" />
              إضافة خادم
            </button>
          </div>

          <ul class="grp-divide">
            <li v-for="s in groupServants" :key="s.servant_id" class="flex items-center justify-between gap-3 px-5 py-3.5 grp-row">
              <div class="flex items-center gap-3 min-w-0">
                <span class="grp-avatar t-saffron !w-10 !h-10 text-sm">{{ s.servant_name.charAt(0) }}</span>
                <div class="min-w-0">
                  <p class="text-sm font-extrabold truncate">{{ s.servant_name }}</p>
                  <p class="grp-muted text-xs truncate">{{ s.servant_email }}</p>
                </div>
              </div>
              <button v-if="user.role === 'admin'" @click="removeServant(s.servant_id)" class="grp-act t-coral">إزالة</button>
            </li>
          </ul>
        </section>

        <!-- نافذة إضافة خادم (أدمن) -->
        <transition name="fade">
          <div v-if="showServantsModal" class="grp-overlay" @click.self="showServantsModal = false">
            <div class="grp-sheet !max-w-md">
              <div class="flex items-center justify-between px-5 pt-5 pb-3">
                <h3 class="text-lg font-extrabold">إضافة خادم للمجموعة</h3>
                <button @click="showServantsModal = false" class="grp-x" aria-label="إغلاق"><Icon name="x" class="w-5 h-5" /></button>
              </div>
              <div class="px-5 pb-3 grp-bottom-line">
                <input v-model="servantSearch" type="search" placeholder="ابحث بالاسم أو الإيميل..." class="grp-input" />
              </div>
              <div class="max-h-64 overflow-y-auto">
                <div v-if="servantsLoading" class="py-8 text-center"><div class="grp-spin"></div></div>
                <div v-else-if="availableServants.length === 0" class="py-8 text-center grp-muted text-sm">
                  كل الخدام النشطين متواجدين في المجموعة
                </div>
                <ul v-else class="grp-divide">
                  <li v-for="s in filteredAvailableServants" :key="s.id">
                    <button @click="addServant(s.id)" class="w-full text-start px-5 py-3 grp-row flex items-center gap-3">
                      <span class="grp-avatar t-lapis !w-9 !h-9 text-sm">{{ s.name.charAt(0) }}</span>
                      <span class="flex-1 min-w-0">
                        <span class="block text-sm font-extrabold truncate">{{ s.name }}</span>
                        <span class="grp-muted block text-xs truncate">{{ s.email }}</span>
                      </span>
                    </button>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </transition>

        <!-- نافذة إضافة أعضاء -->
        <transition name="fade">
          <div v-if="showAdd" class="grp-overlay" @click.self="closeAdd">
            <div class="grp-sheet !max-w-2xl" role="dialog" aria-modal="true" aria-labelledby="add-title">
              <div class="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
                <div class="min-w-0">
                  <h3 id="add-title" class="text-lg font-extrabold">إضافة أعضاء لـ «{{ group.name }}»</h3>
                  <p class="grp-muted text-xs mt-0.5">
                    المخدومين اللي مش في أي مجموعة
                    <span v-if="!addLoading && !addLoadError">({{ candidates.length }})</span>
                  </p>
                </div>
                <button type="button" @click="closeAdd" class="grp-x" aria-label="إغلاق"><Icon name="x" class="w-5 h-5" /></button>
              </div>

              <div v-if="!addLoading && !addLoadError && candidates.length > 0" class="px-5 pb-3 space-y-3 grp-bottom-line">
                <div class="relative">
                  <Icon name="search" class="grp-muted w-4 h-4 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input v-model="addSearch" type="search" placeholder="ابحث بالاسم..." class="grp-input grp-input-search" />
                </div>

                <div v-if="townOptions.length > 2" class="flex items-center gap-2">
                  <span class="grp-muted text-xs shrink-0 w-12 font-semibold">البلد</span>
                  <div class="flex gap-1.5 overflow-x-auto pb-1">
                    <button
                      v-for="t in townOptions"
                      :key="t.value"
                      type="button"
                      @click="townFilter = t.value"
                      class="grp-fchip"
                      :class="{ on: townFilter === t.value }"
                      :aria-pressed="townFilter === t.value"
                    >{{ t.label }} <span class="opacity-60">{{ t.count }}</span></button>
                  </div>
                </div>

                <div v-if="gradeOptions.length > 2" class="flex items-center gap-2">
                  <span class="grp-muted text-xs shrink-0 w-12 font-semibold">المرحلة</span>
                  <div class="flex gap-1.5 overflow-x-auto pb-1">
                    <button
                      v-for="g in gradeOptions"
                      :key="g.value"
                      type="button"
                      @click="gradeFilter = g.value"
                      class="grp-fchip"
                      :class="{ on: gradeFilter === g.value }"
                      :aria-pressed="gradeFilter === g.value"
                    >{{ g.label }} <span class="opacity-60">{{ g.count }}</span></button>
                  </div>
                </div>
              </div>

              <div class="flex-1 overflow-y-auto min-h-[12rem]">
                <div v-if="addLoading" class="py-16 text-center">
                  <div class="grp-spin"></div>
                  <p class="mt-3 text-sm grp-muted">جارٍ تحميل المخدومين...</p>
                </div>

                <div v-else-if="addLoadError" class="py-14 px-5 text-center">
                  <p class="text-sm mb-3 grp-bad">{{ addLoadError }}</p>
                  <button @click="loadCandidates" class="grp-btn-solid">إعادة المحاولة</button>
                </div>

                <div v-else-if="candidates.length === 0" class="py-14 px-5 text-center">
                  <p class="text-3xl mb-2">🎉</p>
                  <p class="text-sm grp-muted">كل المخدومين متوزعين على مجموعات</p>
                </div>

                <div v-else-if="filteredCandidates.length === 0" class="py-14 px-5 text-center">
                  <p class="text-sm grp-muted">مفيش نتايج مطابقة</p>
                  <button @click="resetAddFilters" class="mt-2 text-sm font-extrabold grp-link">مسح الفلاتر</button>
                </div>

                <template v-else>
                  <label class="grp-selectall">
                    <input type="checkbox" class="grp-check" :checked="allVisibleSelected" @change="toggleAllVisible" />
                    <span>تحديد الكل الظاهرين ({{ filteredCandidates.length }})</span>
                  </label>

                  <ul class="grp-divide">
                    <li v-for="m in filteredCandidates" :key="m.id">
                      <label class="grp-pick" :class="{ on: selected.has(m.id) }">
                        <input type="checkbox" class="grp-check" :checked="selected.has(m.id)" @change="toggleSelect(m.id)" />
                        <span class="grp-avatar t-lapis !w-9 !h-9 text-sm">{{ (m.full_name || '?').charAt(0) }}</span>
                        <span class="min-w-0 flex-1">
                          <span class="block text-sm font-extrabold truncate">{{ m.full_name }}</span>
                          <span class="grp-muted text-xs truncate flex items-center gap-3 mt-0.5">
                            <span class="inline-flex items-center gap-1"><Icon name="book" class="w-3 h-3" />{{ m.grade || '—' }}</span>
                            <span v-if="m.address" class="inline-flex items-center gap-1"><Icon name="pin" class="w-3 h-3" />{{ m.address }}</span>
                          </span>
                        </span>
                      </label>
                    </li>
                  </ul>
                </template>
              </div>

              <div class="px-5 py-4 grp-top-line">
                <p v-if="addError" class="text-sm mb-3 grp-bad" role="alert">{{ addError }}</p>
                <div class="flex items-center justify-between gap-3">
                  <div class="text-sm min-w-0">
                    <template v-if="selected.size">
                      اخترت <b>{{ selected.size }}</b>
                      <button type="button" @click="selected.clear()" class="grp-link font-extrabold me-2 ms-2">إلغاء التحديد</button>
                    </template>
                    <span v-else class="grp-muted">اختار مخدومين للإضافة</span>
                  </div>
                  <button type="button" @click="addSelected" :disabled="adding || selected.size === 0" class="grp-btn-solid shrink-0 disabled:opacity-50 disabled:cursor-not-allowed">
                    {{ adding ? 'جارٍ الإضافة...' : selected.size ? `إضافة (${selected.size}) للمجموعة` : 'إضافة للمجموعة' }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </transition>

        <!-- نافذة ترشيح ليدر -->
        <transition name="fade">
          <div v-if="showNominateLeader" class="grp-overlay" @click.self="closeNominateLeader">
            <div class="grp-sheet !max-w-md" role="dialog" aria-modal="true" aria-labelledby="nominate-title">
              <div class="flex items-start justify-between gap-3 px-5 pt-5 pb-3">
                <div class="min-w-0">
                  <h3 id="nominate-title" class="text-lg font-extrabold">ترشيح ليدر لـ «{{ group.name }}»</h3>
                  <p class="grp-muted text-xs mt-0.5">اختر عضو من المجموعة لترشيحه كقائد</p>
                </div>
                <button type="button" @click="closeNominateLeader" class="grp-x" aria-label="إغلاق"><Icon name="x" class="w-5 h-5" /></button>
              </div>

              <div class="flex-1 overflow-y-auto min-h-[12rem] pb-2">
                <div v-if="eligibleForLeader.length === 0" class="py-14 px-5 text-center">
                  <p class="text-sm grp-muted">مفيش أعضاء مؤهلين للترشيح في المجموعة</p>
                </div>

                <ul v-else class="grp-divide">
                  <li v-for="m in eligibleForLeader" :key="m.id">
                    <label class="grp-pick" :class="{ on: selectedLeaderId == m.id }">
                      <input type="radio" class="grp-check" :checked="selectedLeaderId == m.id" @change="selectedLeaderId = String(m.id)" />
                      <span class="grp-avatar t-lapis !w-9 !h-9 text-sm">{{ (m.full_name || '?').charAt(0) }}</span>
                      <span class="min-w-0 flex-1">
                        <span class="block text-sm font-extrabold truncate">{{ m.full_name }}</span>
                        <span class="grp-muted text-xs truncate flex items-center gap-3 mt-0.5">
                          <span class="inline-flex items-center gap-1"><Icon name="book" class="w-3 h-3" />{{ m.grade || '—' }}</span>
                          <span v-if="m.address" class="inline-flex items-center gap-1"><Icon name="pin" class="w-3 h-3" />{{ m.address }}</span>
                        </span>
                      </span>
                    </label>
                  </li>
                </ul>
              </div>

              <div class="px-5 py-4 grp-top-line">
                <p v-if="nominateError" class="text-sm mb-3 grp-bad" role="alert">{{ nominateError }}</p>
                <div class="flex items-center justify-end gap-2">
                  <button type="button" @click="closeNominateLeader" :disabled="nominateLoading" class="grp-btn-line disabled:opacity-50">إلغاء</button>
                  <button type="button" @click="submitNominateLeader" :disabled="nominateLoading || !selectedLeaderId" class="grp-btn-solid disabled:opacity-50 disabled:cursor-not-allowed">
                    {{ nominateLoading ? 'جارٍ الترشيح...' : 'ترشيح' }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </transition>

      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, onBeforeUnmount, h } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import api from '../api/client'
import { useCalculations } from '../composables/useCalculations'
import { calculateGroupScore as calculateGroupScoreUtil } from '../utils/groupScore'
import { ATTENDANCE_WINDOW_MEETINGS, RISK_LEVELS } from '../constants/app'

/* ---------- Icons ---------- */
const ICONS = {
  'arrow-right': 'M9 5l7 7-7 7',
  alert: 'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
  check: 'M20 6 9 17l-5-5',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  trophy: 'M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2z',
  chart: 'M3 3v18h18M7 14l4-4 4 4 5-5',
  plus: 'M12 5v14M5 12h14',
  x: 'M18 6 6 18M6 6l12 12',
  search: 'M21 21l-4.35-4.35M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z',
  pin: 'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0zM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z',
  clock: 'M12 8v4l2 2M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2z',
}

const Icon = {
  props: { name: String },
  setup(props) {
    return () =>
      h('svg', {
        viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true', class: 'shrink-0',
      }, [h('path', { d: ICONS[props.name] || '' })])
  },
}

// بطاقة إحصائية
const Stat = {
  props: {
    label: String,
    value: [String, Number],
    tone: { type: String, default: 'default' },
    hint: { type: String, default: '' },
  },
  setup(props) {
    const toneClass = { default: 't-lapis', ok: 't-aqua', danger: 't-coral', gold: 't-saffron', muted: 't-muted' }
    return () =>
      h('div', { class: ['grp-stat', toneClass[props.tone] || 't-lapis'] }, [
        h('p', { class: 'grp-muted text-xs font-semibold mb-2' }, props.label),
        h('p', { class: 'grp-num text-3xl font-extrabold tabular-nums leading-none' }, String(props.value)),
        props.hint ? h('p', { class: 'grp-muted text-[11px] mt-2 leading-snug' }, props.hint) : null,
      ])
  },
}

const route = useRoute()
const router = useRouter()

const user = JSON.parse(localStorage.getItem('user') || '{}')

/* ---------- Page state ---------- */
const group = ref(null)
const members = ref([])
const followupsMap = ref({})
const attendanceData = ref({}) // { 'YYYY-MM-DD_type': { [memberId]: boolean } }
const challenges = ref([])
const groupChallenges = ref([])
const loading = ref(true)
const loadError = ref('')
const notFound = ref(false)
const successMessage = ref('')
const sortBy = ref('name')

// Group servants state
const groupServants = ref([])
const availableServants = ref([])
const showServantsModal = ref(false)
const servantsLoading = ref(false)
const servantsError = ref('')
const servantSearch = ref('')

// Nominate Leader modal state
const showNominateLeader = ref(false)
const nominateLoading = ref(false)
const nominateError = ref('')
const selectedLeaderId = ref('')

const sortOptions = [
  { value: 'name', label: 'الاسم' },
  { value: 'risk', label: 'الأعلى خطراً' },
  { value: 'attendance', label: 'الأقل حضوراً' },
]

// هل المستخدم هو الخادم المسؤول أو المساعد
const isResponsibleServant = computed(() => {
  if (!group.value || !user.id) return false
  if (group.value.servant_id === user.id || group.value.co_servant_id === user.id) return true
  return false
})

// الأعضاء المؤهلين للترشيح كليدر
const eligibleForLeader = computed(() => {
  return members.value.filter((m) => m.id !== group.value?.leader_id)
})

let successTimer
function showSuccess(text) {
  clearTimeout(successTimer)
  successMessage.value = text
  successTimer = setTimeout(() => (successMessage.value = ''), 3000)
}

/* ---------- الحسابات الموحدة ---------- */
const {
  attendanceRate,
  memberRows,
  needsFollowupCount,
  consecutiveAbsentList,
  consecutiveAbsentCount,
  calculateGroupScore: calcGroupScore,
  getFollowupStatus,
  getConsecutiveAbsent,
  CONSECUTIVE_ABSENT_THRESHOLD: CONSECUTIVE_ABSENT_THRESHOLD_CALC,
  FOLLOWUP_THRESHOLD_DAYS: FOLLOWUP_THRESHOLD_DAYS_CALC,
} = useCalculations(members, attendanceData, followupsMap)

const consecutiveAbsent = consecutiveAbsentList

const avgRisk = computed(() => {
  if (!memberRows.value.length) return 0
  return Math.round(memberRows.value.reduce((s, r) => s + (r.riskScore || 0), 0) / memberRows.value.length)
})

/* ---------- Score ---------- */
const scoreData = computed(() => {
  if (!group.value) return { total: 0, breakdown: [] }
  return calculateGroupScoreUtil(group.value, members.value, groupChallenges.value, challenges.value)
})

/* ---------- Styling helpers (tones) ---------- */
function scoreTone(score) {
  if (score >= 80) return 'aqua'
  if (score >= 40) return 'saffron'
  return 'coral'
}
function scoreLevelLabel(score) {
  if (score >= 80) return 'ممتاز'
  if (score >= 60) return 'جيد'
  if (score >= 40) return 'متوسط'
  return 'ضعيف'
}
function rateTone(rate) {
  if (rate === null) return 't-muted'
  if (rate >= 70) return 't-aqua'
  if (rate >= 50) return 't-saffron'
  return 't-coral'
}
function riskTone(score) {
  if (score >= RISK_LEVELS.high.min) return 't-coral'
  if (score >= RISK_LEVELS.medium.min) return 't-saffron'
  return 't-aqua'
}

function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/groups')
}

/* ---------- Nominate Leader ---------- */
function openNominateLeader() {
  selectedLeaderId.value = ''
  nominateError.value = ''
  showNominateLeader.value = true
}

function closeNominateLeader() {
  showNominateLeader.value = false
}

async function submitNominateLeader() {
  if (!selectedLeaderId.value) {
    nominateError.value = 'اختر عضو لترشيحه'
    return
  }

  nominateLoading.value = true
  nominateError.value = ''

  try {
    await api.post(`/groups/${group.value.id}/nominate-leader`, {
      member_id: Number(selectedLeaderId.value),
    })

    showNominateLeader.value = false
    showSuccess('تم ترشيح العضو كليد بنجاح ✅')
    await loadData(true)
  } catch (e) {
    console.error(e)
    nominateError.value = e.response?.data?.message || 'فشل الترشيح، حاول تاني'
  } finally {
    nominateLoading.value = false
  }
}

/* ---------- Load ---------- */
async function loadData(silent = false) {
  if (!silent) loading.value = true
  loadError.value = ''
  notFound.value = false
  try {
    const { data } = await api.get(`/groups/${route.params.id}/full`)
    group.value = data.group
    members.value = data.members
    followupsMap.value = data.followups
    attendanceData.value = data.attendance
    challenges.value = data.challenges
    groupChallenges.value = data.groupChallenges
  } catch (e) {
    console.error(e)
    if (silent) return
    group.value = null
    notFound.value = e.response?.status === 404
    loadError.value = e.response?.data?.message || 'تأكد من الاتصال بالإنترنت وحاول تاني'
  } finally {
    if (!silent) loading.value = false
  }
}

/* ======================================================
   إضافة أعضاء من المخدومين اللي مش في مجموعات
   ====================================================== */
const showAdd = ref(false)
const candidates = ref([])
const addLoading = ref(false)
const addLoadError = ref('')
const addError = ref('')
const adding = ref(false)
const selected = reactive(new Set())

const addSearch = ref('')
const townFilter = ref('all')
const gradeFilter = ref('all')
const NO_VALUE = '__none__'

function norm(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim()
}

const townKey = (m) => (m.address || '').trim() || NO_VALUE
const gradeKey = (m) => (m.grade || '').trim() || NO_VALUE

function buildOptions(list, keyOf) {
  const map = new Map()
  for (const m of list) {
    const k = keyOf(m)
    map.set(k, (map.get(k) || 0) + 1)
  }
  const opts = [...map.entries()]
    .map(([value, count]) => ({ value, count, label: value === NO_VALUE ? 'غير محدد' : value }))
    .sort((a, b) => (a.value === NO_VALUE) - (b.value === NO_VALUE) || a.label.localeCompare(b.label, 'ar'))
  return [{ value: 'all', label: 'الكل', count: list.length }, ...opts]
}

const townOptions = computed(() => buildOptions(candidates.value, townKey))
const gradeOptions = computed(() => buildOptions(candidates.value, gradeKey))

const filteredCandidates = computed(() => {
  const q = norm(addSearch.value)
  return candidates.value
    .filter((m) => {
      if (townFilter.value !== 'all' && townKey(m) !== townFilter.value) return false
      if (gradeFilter.value !== 'all' && gradeKey(m) !== gradeFilter.value) return false
      if (q && !norm(m.full_name).includes(q)) return false
      return true
    })
    .sort((a, b) => a.full_name.localeCompare(b.full_name, 'ar'))
})

const allVisibleSelected = computed(
  () => filteredCandidates.value.length > 0 && filteredCandidates.value.every((m) => selected.has(m.id)),
)

function toggleSelect(id) {
  if (selected.has(id)) selected.delete(id)
  else selected.add(id)
}

function toggleAllVisible() {
  if (allVisibleSelected.value) filteredCandidates.value.forEach((m) => selected.delete(m.id))
  else filteredCandidates.value.forEach((m) => selected.add(m.id))
}

function resetAddFilters() {
  addSearch.value = ''
  townFilter.value = 'all'
  gradeFilter.value = 'all'
}

// المخدوم "من غير مجموعة" = مفيش group_id ولا group_name
const hasGroup = (m) => !!(m.group_id || m.group_name)

async function loadCandidates() {
  addLoading.value = true
  addLoadError.value = ''
  try {
    const { data } = await api.get('/members')
    const inThisGroup = new Set(members.value.map((m) => m.id))
    candidates.value = data.filter((m) => !hasGroup(m) && !inThisGroup.has(m.id))
  } catch (e) {
    console.error(e)
    addLoadError.value = e.response?.data?.message || 'فشل تحميل المخدومين'
  } finally {
    addLoading.value = false
  }
}

function openAdd() {
  selected.clear()
  resetAddFilters()
  addError.value = ''
  showAdd.value = true
  loadCandidates()
}

function closeAdd() {
  if (adding.value) return
  showAdd.value = false
}

async function addSelected() {
  if (!selected.size || adding.value) return
  adding.value = true
  addError.value = ''
  try {
    const ids = [...selected]
    await api.post(`/groups/${group.value.id}/members`, { member_ids: ids })
    showAdd.value = false
    showSuccess(`تمت إضافة ${ids.length} مخدوم للمجموعة ✅`)
    selected.clear()
    await loadData(true)
  } catch (e) {
    console.error(e)
    addError.value = e.response?.data?.message || 'فشلت الإضافة، حاول تاني'
  } finally {
    adding.value = false
  }
}

/* ---------- Group Servants ---------- */
async function loadGroupServants() {
  try {
    const { data } = await api.get(`/groups/${group.value.id}/servants`)
    groupServants.value = data
  } catch (e) {
    console.error(e)
  }
}

async function loadAvailableServants() {
  servantsLoading.value = true
  servantsError.value = ''
  try {
    const { data } = await api.get('/users', {
      params: { role: 'servant', status: 'active', limit: 200 },
    })
    const assignedIds = new Set(groupServants.value.map((s) => s.servant_id))
    availableServants.value = data.filter((s) => !assignedIds.has(s.id))
  } catch (e) {
    console.error(e)
    servantsError.value = e.response?.data?.message || 'فشل التحميل'
  } finally {
    servantsLoading.value = false
  }
}

async function addServant(servantId) {
  try {
    await api.post(`/groups/${group.value.id}/servants`, { servant_id: servantId })
    showServantsModal.value = false
    showSuccess('تم إضافة الخادم للمجموعة ✅')
    await loadGroupServants()
  } catch (e) {
    console.error(e)
    alert(e.response?.data?.message || 'فشلت الإضافة')
  }
}

async function removeServant(servantId) {
  if (!confirm('إزالة هذا الخادم من المجموعة؟')) return
  try {
    await api.delete(`/groups/${group.value.id}/servants/${servantId}`)
    showSuccess('تم إزالة الخادم من المجموعة ✅')
    await loadGroupServants()
  } catch (e) {
    console.error(e)
    alert(e.response?.data?.message || 'فشلت الإزالة')
  }
}

const filteredAvailableServants = computed(() => {
  const q = servantSearch.value.toLowerCase()
  return availableServants.value.filter(
    (s) => s.name.toLowerCase().includes(q) || s.email.toLowerCase().includes(q),
  )
})

/* ---------- Escape + قفل سكرول الصفحة ---------- */
function onKeydown(e) {
  if (e.key === 'Escape' && showAdd.value) closeAdd()
  if (e.key === 'Escape' && showServantsModal.value) showServantsModal.value = false
}

watch(showAdd, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
})

watch(showServantsModal, (open) => {
  if (open) loadAvailableServants()
  document.body.style.overflow = open ? 'hidden' : ''
})

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  loadData()
  loadGroupServants()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
  clearTimeout(successTimer)
})
</script>

<style>
/* نفس هوية الداشبورد: حبر + لازورد + زعفران + أكوا + مرجاني */
.grp {
  --hero: 11 27 58; --lapis: 47 91 255; --aqua: 14 165 146; --saffron: 232 163 23; --coral: 226 85 88;
  --page: 243 246 252; --card: 255 255 255; --line: 228 233 243; --text: 14 27 51; --muted: 99 112 140;
  background: rgb(var(--page)); color: rgb(var(--text));
}
:is(.dark, [data-theme='dark']) .grp {
  --hero: 20 36 84; --lapis: 125 154 255; --aqua: 45 212 191; --saffron: 251 191 36; --coral: 255 120 120;
  --page: 8 14 30; --card: 15 25 50; --line: 33 47 84; --text: 232 238 251; --muted: 142 158 192;
}
.grp .t-lapis { --tone: var(--lapis); }
.grp .t-aqua { --tone: var(--aqua); }
.grp .t-saffron { --tone: var(--saffron); }
.grp .t-coral { --tone: var(--coral); }
.grp .t-muted { --tone: var(--muted); }
.grp .grp-muted { color: rgb(var(--muted)); }
.grp .grp-num { color: rgb(var(--tone)); }
.grp .grp-bad { color: rgb(var(--coral)); }
.grp .grp-link { color: rgb(var(--lapis)); }
.grp .grp-link:hover { text-decoration: underline; }

.grp .grp-card { background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.75rem; }
.grp .grp-skel { background: rgb(var(--line) / 0.6); border-radius: 1.75rem; }
.grp .grp-divide > * + * { border-top: 1px solid rgb(var(--line)); }
.grp .grp-bottom-line { border-bottom: 1px solid rgb(var(--line)); }
.grp .grp-top-line { border-top: 1px solid rgb(var(--line)); }
.grp .grp-row { transition: background-color 0.15s; }
.grp .grp-row:hover { background: rgb(var(--page) / 0.7); }
.grp .grp-dot { width: 6px; height: 6px; border-radius: 99px; background: currentColor; display: inline-block; }
.grp .grp-count { display: inline-block; min-width: 1.6rem; text-align: center; padding: 0.05rem 0.55rem; border-radius: 99px; font-size: 0.75rem; font-weight: 800; background: rgb(var(--line)); color: rgb(var(--muted)); }

/* الهيرو */
.grp .grp-hero {
  position: relative; overflow: hidden; border-radius: 2rem; color: #fff;
  background:
    radial-gradient(55% 90% at 100% 0%, rgb(47 91 255 / 0.5), transparent 62%),
    radial-gradient(50% 80% at 0% 100%, rgb(20 184 166 / 0.32), transparent 62%),
    rgb(var(--hero));
}
.grp .grp-pill { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.35rem 0.9rem; border-radius: 99px; font-size: 0.75rem; font-weight: 700; background: rgb(255 255 255 / 0.12); border: 1px solid rgb(255 255 255 / 0.18); color: #fff; }

/* الأزرار */
.grp .grp-btn-gold, .grp .grp-btn-glass, .grp .grp-btn-solid, .grp .grp-btn-line { display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem; border-radius: 1rem; font-size: 0.85rem; font-weight: 800; padding: 0.7rem 1.3rem; transition: transform 0.15s, background-color 0.15s, border-color 0.15s; }
.grp .grp-btn-gold { background: rgb(var(--saffron)); color: #231703; box-shadow: 0 10px 24px -10px rgb(245 176 36 / 0.7); }
.grp .grp-btn-gold:hover { transform: translateY(-2px); }
.grp .grp-btn-glass { background: rgb(255 255 255 / 0.12); border: 1px solid rgb(255 255 255 / 0.25); color: #fff; }
.grp .grp-btn-glass:hover { background: rgb(255 255 255 / 0.22); }
.grp .grp-btn-solid { background: rgb(var(--hero)); color: #fff; }
.grp .grp-btn-solid:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 10px 22px -12px rgb(var(--hero) / 0.8); }
.grp .grp-btn-line { border: 1px solid rgb(var(--line)); color: rgb(var(--muted)); background: rgb(var(--card)); }
.grp .grp-btn-line:hover { color: rgb(var(--lapis)); border-color: rgb(var(--lapis) / 0.6); }
.grp .grp-act { padding: 0.35rem 0.85rem; border-radius: 0.75rem; font-size: 0.75rem; font-weight: 800; background: rgb(var(--tone) / 0.12); color: rgb(var(--tone)); transition: all 0.15s; }
.grp .grp-act:hover { background: rgb(var(--tone)); color: #fff; }
.grp .grp-x { width: 2.25rem; height: 2.25rem; border-radius: 99px; display: grid; place-items: center; flex-shrink: 0; color: rgb(var(--muted)); transition: all 0.15s; }
.grp .grp-x:hover { background: rgb(var(--page)); color: rgb(var(--text)); }

/* عناصر مشتركة */
.grp .grp-chip { width: 2.75rem; height: 2.75rem; border-radius: 0.9rem; display: grid; place-items: center; flex-shrink: 0; background: rgb(var(--tone) / 0.14); color: rgb(var(--tone)); }
.grp .grp-avatar { width: 2.75rem; height: 2.75rem; border-radius: 1rem; display: grid; place-items: center; flex-shrink: 0; font-weight: 800; background: rgb(var(--tone) / 0.14); color: rgb(var(--tone)); }
.grp .grp-pill-soft { display: inline-flex; align-items: center; padding: 0.15rem 0.65rem; border-radius: 99px; font-size: 0.7rem; font-weight: 800; background: rgb(var(--tone) / 0.13); color: rgb(var(--tone)); white-space: nowrap; }
.grp .grp-stat { position: relative; overflow: hidden; background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.5rem; padding: 1.1rem 1.2rem; }
.grp .grp-stat::before { content: ''; position: absolute; inset-inline: 0; top: 0; height: 3px; background: rgb(var(--tone)); }
.grp .grp-risk { min-width: 3rem; padding: 0.5rem 0.4rem; border-radius: 1rem; background: rgb(var(--tone) / 0.1); }
.grp .grp-toast { display: flex; align-items: center; gap: 0.6rem; margin-bottom: 1.25rem; border-radius: 1rem; padding: 0.75rem 1rem; font-size: 0.875rem; font-weight: 700; background: rgb(var(--aqua) / 0.13); border: 1px solid rgb(var(--aqua) / 0.4); color: rgb(var(--aqua)); }

/* تبويبات الترتيب */
.grp .grp-tabs { display: inline-flex; padding: 3px; border-radius: 0.95rem; background: rgb(var(--page)); border: 1px solid rgb(var(--line)); }
.grp .grp-tab { padding: 0.4rem 0.85rem; border-radius: 0.7rem; font-size: 0.75rem; font-weight: 800; color: rgb(var(--muted)); transition: all 0.15s; }
.grp .grp-tab.on { background: rgb(var(--hero)); color: #fff; }

/* الحقول */
.grp .grp-input { width: 100%; border-radius: 1rem; border: 1px solid rgb(var(--line)); background: rgb(var(--card)); color: rgb(var(--text)); padding: 0.7rem 0.95rem; font-size: 0.875rem; transition: border-color 0.15s, box-shadow 0.15s; }
.grp .grp-input-search { padding-inline-start: 2.6rem; }
.grp .grp-input::placeholder { color: rgb(var(--muted)); }
.grp .grp-input:focus { outline: none; border-color: rgb(var(--lapis)); box-shadow: 0 0 0 3px rgb(var(--lapis) / 0.18); }
.grp .grp-check { width: 1.05rem; height: 1.05rem; flex-shrink: 0; accent-color: rgb(var(--lapis)); }
.grp .grp-fchip { flex-shrink: 0; padding: 0.3rem 0.8rem; border-radius: 99px; font-size: 0.75rem; font-weight: 800; white-space: nowrap; background: rgb(var(--page)); border: 1px solid rgb(var(--line)); color: rgb(var(--muted)); transition: all 0.15s; }
.grp .grp-fchip.on { background: rgb(var(--hero)); border-color: rgb(var(--hero)); color: #fff; }
.grp .grp-selectall { position: sticky; top: 0; z-index: 10; display: flex; align-items: center; gap: 0.75rem; padding: 0.7rem 1.25rem; font-size: 0.85rem; font-weight: 700; cursor: pointer; background: rgb(var(--page)); border-bottom: 1px solid rgb(var(--line)); }
.grp .grp-pick { display: flex; align-items: center; gap: 0.8rem; padding: 0.65rem 1.25rem; cursor: pointer; transition: background-color 0.15s; }
.grp .grp-pick:hover { background: rgb(var(--page) / 0.7); }
.grp .grp-pick.on { background: rgb(var(--lapis) / 0.08); }
.grp .grp-spin { width: 1.8rem; height: 1.8rem; margin: 0 auto; border-radius: 99px; border: 2px solid rgb(var(--line)); border-top-color: rgb(var(--lapis)); animation: grp-spin 0.8s linear infinite; }
@keyframes grp-spin { to { transform: rotate(360deg); } }

/* النوافذ */
.grp .grp-overlay { position: fixed; inset: 0; z-index: 50; display: flex; align-items: flex-end; justify-content: center; background: rgb(6 12 28 / 0.6); backdrop-filter: blur(6px); }
@media (min-width: 640px) { .grp .grp-overlay { align-items: center; padding: 1rem; } }
.grp .grp-sheet { display: flex; flex-direction: column; width: 100%; max-height: 92vh; border-radius: 1.75rem 1.75rem 0 0; background: rgb(var(--card)); border: 1px solid rgb(var(--line)); box-shadow: 0 30px 60px -20px rgb(0 0 0 / 0.5); }
@media (min-width: 640px) { .grp .grp-sheet { border-radius: 1.75rem; } }

.grp .fade-enter-active, .grp .fade-leave-active { transition: opacity 0.25s ease; }
.grp .fade-enter-from, .grp .fade-leave-to { opacity: 0; }

.grp a:focus-visible, .grp button:focus-visible, .grp input:focus-visible { outline: 2px solid rgb(var(--lapis)); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .grp * { transition: none !important; animation: none !important; } }
</style>