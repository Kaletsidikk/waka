'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  CreditCard,
  Info,
  Radio,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import { apiFetch, ApiError } from '@/lib/api';
import { LanguageSwitcher, useI18n } from '@/lib/i18n';
import { WakaBrand, WakaDivider } from '@/components/WakaMotifs';

export default function RegisterPage() {
  const { locale } = useI18n();
  const isAm = locale === 'am';

  const [fullName, setFullName] = useState('');
  const [telegramPhone, setTelegramPhone] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState('');
  const [address, setAddress] = useState('');
  const [previousEducation, setPreviousEducation] = useState('');
  const [desiredSubject, setDesiredSubject] = useState('');
  const [learningMethod, setLearningMethod] = useState('');
  const [paymentAbility, setPaymentAbility] = useState('');
  const [receiptData, setReceiptData] = useState<string | null>(null);
  const [receiptName, setReceiptName] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  function handleReceiptChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setError(isAm ? 'የፋይሉ መጠን ከ8MB መብለጥ የለበትም።' : 'File size must be under 8MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 1200;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setReceiptData(canvas.toDataURL('image/jpeg', 0.78));
          setReceiptName(file.name);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{ id: string }>('/applications', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          telegramPhone,
          email: email || undefined,
          gender,
          address,
          previousEducation,
          desiredSubject,
          learningMethod,
          paymentAbility,
          receiptData: receiptData || undefined,
        }),
      });
      setSubmittedId(res.id);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : isAm
            ? 'ምዝገባውን መላክ አልተቻለም። እባክዎ ደግመው ይሞክሩ።'
            : 'Failed to submit registration. Please try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="waka-lattice-bg min-h-screen bg-[#FAF8F2] text-[#292D29]">
      {/* Solid top bar */}
      <header className="sticky top-0 z-30 border-b border-[#E5DFD0] bg-white shadow-xs">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <Link href="/" className="inline-block">
            <WakaBrand />
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link
              href="/login"
              className="rounded-xl bg-[#244C3A] px-4 py-2 text-xs font-semibold text-[#FAF8F2] transition hover:bg-[#1B3B2D] sm:text-sm"
            >
              {isAm ? 'ግባ' : 'Sign In'}
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-8 sm:py-10">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#244C3A] hover:underline sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" />
            {isAm ? 'ወደ ዋናው ገጽ' : 'Back to Home'}
          </Link>
        </div>

        {/* Title Card */}
        <section className="waka-manuscript-card overflow-hidden rounded-3xl">
          <div className="relative aspect-[16/4.2] w-full overflow-hidden border-b border-[#B89552]/35 bg-[#1B2220]">
            <img
              src="/images/waka-login-banner.webp"
              alt="WAKA Abnet School Registration Banner"
              className="h-[113%] w-full object-cover object-top"
            />
          </div>
          <div className="p-6 sm:p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#B89552]">
              {isAm ? 'የአብነት ትምህርት ቤት ምዝገባ' : 'Abnet School Registration'}
            </p>
            <h1 className="font-serif-waka mt-2 text-2xl font-semibold text-[#244C3A] sm:text-3xl">
              {isAm
                ? 'የዋካ አብነት ት/ቤት መመዝገቢያ'
                : 'WAKA Abnet School Registration'}
            </h1>
            <p className="mt-2 text-xs text-[#626862] sm:text-sm">
              {isAm
                ? '(ይህን መግለጫ እስከ መጨረሻው ያንቡት።) በዋካ አብነት ት/ቤታችን ከመጀመሪያው ከ"በስመ አብ" ጀምሮ በማንኛውም ጊዜ አዳዲስ ተማሪዎችን እንቀበላለን።'
                : '(Please read this entire guide carefully.) From the very beginning ("Besme Ab"), WAKA Abnet School welcomes new students at any time.'}
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {(isAm
                ? ['📜 የንባብ', '📜 የዜማ', '📜 የአቋቋም', '📜 የዝማሬ']
                : ['📜 Nibab (Reading)', '📜 Zema', '📜 Aquaquam', '📜 Zimare']
              ).map((item) => (
                <span
                  key={item}
                  className="rounded-xl border border-[#E5DFD0] bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#244C3A] sm:text-sm"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Complete Rules & Notes */}
        <section className="grid gap-4 md:grid-cols-2">
          {/* Teaching Method & Schedule */}
          <div className="waka-manuscript-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2 text-[#244C3A]">
              <Radio className="h-4 w-4 text-[#B89552]" />
              <h2 className="font-serif-waka text-lg font-semibold">
                {isAm ? 'የትምህርት አሰጣጥ' : 'How Classes Are Taught'}
              </h2>
            </div>
            <div className="mt-3 space-y-3 text-xs leading-relaxed text-[#292D29] sm:text-sm">
              <p>
                {isAm
                  ? 'መጀመሪያ ተማሪው ከተለቀቀው ትምህርት የሚፈልገውን በግሉ ያጠናል። ተማሪውም ያንን አጥንቶ ይመጣና ከዚህ በታች ካሉት ከ፪ቱ መንገዶች በሚመቼው በአንዱ መንገድ መርጦ ለመምህሩ ያቀርባል፦'
                  : 'First, the student studies the assigned lesson independently, then presents to the teacher through whichever of the two formats suits them best:'}
              </p>
              <div className="rounded-xl border border-[#E5DFD0] bg-white/75 p-3">
                <div className="font-semibold text-[#244C3A]">
                  {isAm ? '፩) የቀጥታ ሥርጭት (Live)' : '1) Live Session'}
                </div>
                <p className="mt-1 text-xs text-[#626862]">
                  {isAm
                    ? 'በቀጥታ ሥርጭቱ ሰዓት በመገኘት ያጠኑትን ለመምህሩ ማሰማት ነው። የቀጥታ ሥርጭቱ የሚጀምርበትና የሚያልቅበት ቋሚ ሰዓት ስለሚኖር የጊዜ ገደብ ይኖረዋል። ቢኾንም የትምህርት ሰዓቱ ኹሉንም ተማሪዎች ያማከለ እንዲኾን ይደረጋል። ለእያንዳንዱ ተማሪም በቂ ጊዜ ይሰጣል። ዝርዝሩ ወደ ጉባኤ ቤቱ ከገቡ በኋላ የሚገለፅ ይኾናል።'
                    : 'Join at the scheduled live time to recite what you studied to the teacher. Live sessions have a fixed start/end window scheduled to accommodate all students, with enough time for each student. Exact details are shared after admission.'}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5DFD0] bg-white/75 p-3">
                <div className="font-semibold text-[#244C3A]">
                  {isAm
                    ? '፪) በቀጥታ ሥርጭት መማር ለማይመቻቸው'
                    : '2) Voice Recording (Flexible)'}
                </div>
                <p className="mt-1 text-xs text-[#626862]">
                  {isAm
                    ? 'በድምፅ ቀድቶ መማሪያ ጉባኤው (ግሩፕ) ላይ በመልቀቅ መምህሩ ሲገቡ የኹሉንም በተራ ያርማሉ። የድምፅ ቅጂ በመላክ ለሚማሩ የቀንና ሰዓት ገደብ ሳይኖረው ተማሪዎች በማንኛውም ሰዓት ጉባኤ ቤቱ ላይ በድምፅ ይልኩና አስተማሪ በሚገባ ሰዓት ይታረማል።'
                    : 'For students who cannot attend live: record and send your recitation in the study group at any time without day/time limits, and the teacher reviews and corrects each student in turn.'}
                </p>
              </div>
            </div>
          </div>

          {/* Prerequisites */}
          <div className="waka-manuscript-card rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2 text-[#244C3A]">
              <BookOpen className="h-4 w-4 text-[#B89552]" />
              <h2 className="font-serif-waka text-lg font-semibold">
                {isAm ? 'አንዳንድ ቅድመ ኹኔታዎች' : 'Prerequisites'}
              </h2>
            </div>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-[#292D29] sm:text-sm">
              <li>
                •{' '}
                {isAm
                  ? 'ንባብ የኹሉም ትምህርቶች መጀመሪያ ነው። ንባብ ሳይማሩ ሌላውን መማር አይችሉም።'
                  : 'Nibab (Reading) is the foundation of all studies. You cannot advance to other subjects without completing Reading.'}
              </li>
              <li>
                •{' '}
                {isAm
                  ? 'ንባብ ማለትም በሽምደዳ ከጸሎት ዘዘወትር እስከ መልክአ ኢየሱስ እና በንባብ ደግሞ ወንጌለ ዮሐንስና መዝሙረ ዳዊት ነው።'
                  : 'Reading includes memorizing from Tselote Ze-Zewetir through Melka Eyesus, and fluent reading of the Gospel of John and the Psalms of David (Mezmure Dawit).'}
              </li>
              <li>
                •{' '}
                {isAm
                  ? 'ንባብ የጨረሰ ተማሪ ዜማ መማር ይችላል።'
                  : 'Students who have completed Reading may study Zema.'}
              </li>
              <li>
                •{' '}
                {isAm
                  ? 'አቋቋምና ዝማሬ መዋሥእት ለመማር ግን ከንባብ በተጨማሪ በዜማው የገፋ፣ ቢያንስ ምዕራፍና ጾመ ድጓ ግማሽ ግማሽ ያደረሰ መኾን አለበት።'
                  : 'To study Aquaquam and Zimare Mewasit, in addition to Reading, students should have progressed in Zema (at least half of Miraf and Tsome Digua).'}
              </li>
              <li className="text-[#626862]">
                •{' '}
                {isAm
                  ? 'ኾኖም በዜማው ሳይገፋ አቋቋምና ዝማሬ መዋሥእት መማር ለሚፈልግ ይዞታው በግል ታይቶ እንዲማር ሊፈቀድለት ይችላል።'
                  : 'However, those wishing to learn Aquaquam or Zimare Mewasit without prior Zema may be evaluated individually for permission.'}
              </li>
            </ul>
          </div>
        </section>

        {/* Payment Rules & Notes */}
        <section className="waka-manuscript-card rounded-2xl p-5 sm:p-6">
          <div className="flex items-center gap-2 text-[#244C3A]">
            <CreditCard className="h-4 w-4 text-[#B89552]" />
            <h2 className="font-serif-waka text-lg font-semibold">
              {isAm ? 'የክፍያ ሕግና ደንብ' : 'Tuition Rules & Payment Policy'}
            </h2>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div className="space-y-2.5 rounded-xl border border-[#E5DFD0] bg-white/75 p-4 text-xs leading-relaxed text-[#292D29] sm:text-sm">
              <div className="font-semibold text-[#244C3A]">
                {isAm ? '፩) መክፈል ለሚችሉ (ቅድመ ክፍያ)' : '1) Paying Students (Prepaid)'}
              </div>
              <ul className="space-y-1 text-[#292D29]">
                <li>
                  • {isAm ? 'በኢትዮጵያ፦ ' : 'In Ethiopia: '}
                  <strong>3000 ETB</strong> / {isAm ? 'ወር' : 'month'}
                </li>
                <li>
                  • {isAm ? 'ከኢትዮጵያ ውጪ ለሚኖሩ፦ ' : 'Outside Ethiopia: '}
                  <strong>$40</strong> / {isAm ? 'ወር' : 'month'}
                </li>
              </ul>
              <p className="pt-1 text-xs text-[#626862]">
                {isAm
                  ? 'መቼ እንክፈል፦ በሀገር ውስጥ ያሉ ወር በገባ ኹሌም ከ20-30 ባለው ጊዜ ውስጥ በየወሩ መላክ አለባቸው። ከሀገር ውጪ ያሉ ደግሞ ትምህርቱን ከጀመሩ እስከ ሁለት ሳምንት ባለው ጊዜ የ3 ወር፣ የ6 ወር ወይም የዓመቱን መላክ ይጠበቅባቸዋል።'
                  : 'Schedule: Local students pay monthly between the 20th and 30th of each month. International students pay 3, 6, or 12 months within two weeks of starting.'}
              </p>
              <div className="rounded-lg border border-[#B89552]/40 bg-[#F3ECDC]/70 p-2.5 text-xs">
                <div className="font-semibold text-[#244C3A]">
                  {isAm ? 'አካውንት ቁጥር (ንግድ ባንክ / CBE)' : 'Commercial Bank of Ethiopia (CBE)'}
                </div>
                <div className="mt-0.5 font-mono text-sm font-bold text-[#292D29]">
                  1000267314393 — Biruk Abera
                </div>
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-[#E5DFD0] bg-white/75 p-4 text-xs leading-relaxed text-[#292D29] sm:text-sm">
              <div className="font-semibold text-[#244C3A]">
                {isAm ? 'ማሳሰቢያ እና ነፃ እድል' : 'Important Notes & Free Access'}
              </div>
              <ul className="space-y-1.5 text-xs text-[#626862]">
                <li>
                  ፩){' '}
                  {isAm
                    ? 'ክፍያ ከፈጸሙ በኋላ የክፍያ ማረጋገጫውን ፎቶ ወይም screenshot ከታች ባለው የመመዝገቢያ ቅጽ ላይ በቀጥታ ይጫኑ።'
                    : 'After completing your transfer, upload a photo or screenshot of your payment receipt directly in the registration form below.'}
                </li>
                <li>
                  ፪){' '}
                  {isAm
                    ? 'ከኢትዮጵያ ውጪ የሚኖሩ ተማሪዎች አስተማማኝ እና ፈጣን የገንዘብ መላኪያ መንገድ እንዲጠቀሙ ይመከራል።'
                    : 'Students outside Ethiopia are encouraged to use a reliable international transfer method.'}
                </li>
                <li>
                  ፫){' '}
                  {isAm
                    ? 'የክፍያ ማረጋገጫውን በተቀመጠው የጊዜ ገደብ ውስጥ በወቅቱ በመላክ የምዝገባና የክፍል አገልግሎትዎ ያለምንም መዘግየት እንዲቀጥል እናሳስባለን።'
                    : 'Please submit your payment confirmation within the scheduled window so your enrollment and class access continue smoothly without interruption.'}
                </li>
              </ul>
              <div className="rounded-lg border border-[#244C3A]/20 bg-[#244C3A]/5 p-2.5 text-xs text-[#244C3A]">
                <strong>{isAm ? '፪) መክፈል ለማይችሉ፦ ' : '2) Scholarship / Free Access: '}</strong>
                {isAm
                  ? 'በዋካ የትምህርት ሥርዓት በተዘጋጁ የተቀረጹ የድምፅና የቪዲዮ ትምህርቶች በነፃ መማር ይቻላል።'
                  : 'Students unable to pay tuition may study free of charge through WAKA’s recorded lesson archive.'}
              </div>
              <div className="flex items-start gap-2 rounded-lg border border-[#E5DFD0] bg-white p-2.5 text-xs text-[#626862]">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B89552]" />
                <span>
                  {isAm
                    ? 'ፎርሙን ከላኩ በኋላ የዋካ አስተዳደር ማመልከቻዎን መርምሮ የመማሪያ ክፍል መግቢያ መረጃውን በቴሌግራም ወይም በኢሜይል ይልክልዎታል።'
                    : 'Once you submit this form, WAKA Administration will review your application and send your classroom access details via Telegram or email.'}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Registration Form or Success Confirmation */}
        {submittedId ? (
          <section className="waka-manuscript-card rounded-3xl p-6 text-center sm:p-10">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#244C3A]/10 text-[#244C3A]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h2 className="font-serif-waka mt-4 text-2xl font-semibold text-[#244C3A]">
              {isAm ? 'ምዝገባዎ በተሳካ ሁኔታ ተልኳል!' : 'Registration Submitted Successfully!'}
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-[#292D29]">
              {isAm
                ? 'የዋካ አስተዳደር ማመልከቻዎን ተመልክቶ በቴሌግራም ቁጥርዎ ወደ ክፍሉ የምትገቡበትን መረጃ ይልክልዎታል።'
                : 'WAKA Administration will review your application and send your class access details via your Telegram number.'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/login"
                className="rounded-xl bg-[#244C3A] px-5 py-2.5 text-sm font-semibold text-[#FAF8F2] transition hover:bg-[#1B3B2D]"
              >
                {isAm ? 'ወደ መግቢያ ሂድ' : 'Go to Sign In'}
              </Link>
              <Link
                href="/"
                className="rounded-xl border border-[#E5DFD0] bg-white px-5 py-2.5 text-sm font-medium text-[#292D29] transition hover:border-[#B89552]"
              >
                {isAm ? 'ወደ ዋናው ገጽ' : 'Back to Home'}
              </Link>
            </div>
          </section>
        ) : (
          <section className="waka-manuscript-card rounded-3xl p-6 sm:p-8">
            <h2 className="font-serif-waka text-xl font-semibold text-[#244C3A] sm:text-2xl">
              {isAm ? 'የተማሪ መመዝገቢያ ቅጽ' : 'Student Registration Form'}
            </h2>
            <WakaDivider className="my-4" />

            {error && (
              <div className="mb-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#292D29]">
                    {isAm ? 'ሙሉ ስም *' : 'Full Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-white/80 px-3.5 py-2.5 text-sm focus:border-[#244C3A] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#292D29]">
                    {isAm
                      ? 'ስልክ ቊጥር (ቴሌግራም የምትጠቀሙበትን) *'
                      : 'Phone Number (Telegram) *'}
                  </label>
                  <input
                    type="tel"
                    required
                    value={telegramPhone}
                    onChange={(e) => setTelegramPhone(e.target.value)}
                    placeholder="+251..."
                    className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-white/80 px-3.5 py-2.5 text-sm focus:border-[#244C3A] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#292D29]">
                    {isAm ? 'ፆታ *' : 'Gender *'}
                  </label>
                  <div className="mt-2 flex gap-4">
                    {[
                      { value: 'ወንድ', label: isAm ? 'ወንድ' : 'Male (ወንድ)' },
                      { value: 'ሴት', label: isAm ? 'ሴት' : 'Female (ሴት)' },
                    ].map((opt) => (
                      <label
                        key={opt.value}
                        className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#E5DFD0] bg-white/75 px-4 py-2 text-sm"
                      >
                        <input
                          type="radio"
                          name="gender"
                          required
                          value={opt.value}
                          checked={gender === opt.value}
                          onChange={(e) => setGender(e.target.value)}
                          className="accent-[#244C3A]"
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#292D29]">
                    {isAm ? 'ኢሜይል (አማራጭ)' : 'Email (Optional, for portal login)'}
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-white/80 px-3.5 py-2.5 text-sm focus:border-[#244C3A] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292D29]">
                  {isAm ? 'የመኖርያ አድራሻ *' : 'Residence Address (Country / City) *'}
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-white/80 px-3.5 py-2.5 text-sm focus:border-[#244C3A] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-[#292D29]">
                    {isAm
                      ? 'ከዚኽ በፊት የተማራችኹት የአብነት ትምህርት *'
                      : 'Previous Abnet Education *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={previousEducation}
                    onChange={(e) => setPreviousEducation(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-white/80 px-3.5 py-2.5 text-sm focus:border-[#244C3A] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#292D29]">
                    {isAm
                      ? 'አኹን መማር የሚፈልጉት ትምህርት *'
                      : 'Subject You Want to Study Now *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={desiredSubject}
                    onChange={(e) => setDesiredSubject(e.target.value)}
                    placeholder={isAm ? 'ንባብ / ዜማ / አቋቋም / ዝማሬ መዋሥእት' : 'Nibab / Zema / Aquaquam / Zimare Mewasit'}
                    className="mt-1.5 w-full rounded-xl border border-[#E5DFD0] bg-white/80 px-3.5 py-2.5 text-sm focus:border-[#244C3A] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292D29]">
                  {isAm ? 'መማር ምትፈልጉት *' : 'Preferred Learning Method *'}
                </label>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  {[
                    {
                      value: 'በድምጽ ሪከርድ(voice Record)',
                      label: isAm
                        ? 'በድምጽ ሪከርድ (Voice Record)'
                        : 'Voice Recording (በድምጽ ሪከርድ)',
                    },
                    {
                      value: 'ቀጥታ ስርጭት(live)',
                      label: isAm ? 'ቀጥታ ስርጭት (Live)' : 'Live Broadcast (ቀጥታ ስርጭት)',
                    },
                  ].map((opt) => (
                    <label
                      key={opt.value}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5DFD0] bg-white/75 px-4 py-3 text-sm"
                    >
                      <input
                        type="radio"
                        name="learningMethod"
                        required
                        value={opt.value}
                        checked={learningMethod === opt.value}
                        onChange={(e) => setLearningMethod(e.target.value)}
                        className="accent-[#244C3A]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#292D29]">
                  {isAm
                    ? 'ከላይ በተቀመጠው መሠረት ወርኃዊ ክፍያውን መክፈል ይችላሉ ? *'
                    : 'Can you pay the monthly fee as stated above? *'}
                </label>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  {[
                    {
                      value: 'አዎ እችላለሁ።',
                      label: isAm ? 'አዎ እችላለሁ።' : 'Yes, I can pay (አዎ እችላለሁ)',
                    },
                    {
                      value: 'አይ መክፈል አልችልም በነፃ ይደረግልኝ።',
                      label: isAm
                        ? 'አይ መክፈል አልችልም በነፃ ይደረግልኝ።'
                        : 'No, please grant free access (በነፃ ይደረግልኝ)',
                    },
                  ].map((opt) => (
                    <label
                      key={opt.value}
                      className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[#E5DFD0] bg-white/75 px-4 py-3 text-sm"
                    >
                      <input
                        type="radio"
                        name="paymentAbility"
                        required
                        value={opt.value}
                        checked={paymentAbility === opt.value}
                        onChange={(e) => setPaymentAbility(e.target.value)}
                        className="accent-[#244C3A]"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {paymentAbility === 'አዎ እችላለሁ።' && (
                <div className="rounded-2xl border border-[#B89552]/40 bg-[#F3ECDC]/45 p-4">
                  <label className="block text-xs font-semibold text-[#244C3A]">
                    {isAm
                      ? 'የክፍያ ደረሰኝ / Screenshot ይጫኑ (አማራጭ)'
                      : 'Upload Payment Receipt / Screenshot (Optional)'}
                  </label>
                  <p className="mt-0.5 text-[11px] text-[#626862]">
                    {isAm
                      ? 'ወደ 1000267314393 (Biruk Abera) ከከፈሉ የደረሰኙን ፎቶ እዚህ ይጫኑ።'
                      : 'If you have transferred to CBE 1000267314393 (Biruk Abera), attach your receipt image here.'}
                  </p>

                  {receiptData ? (
                    <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#E5DFD0] bg-white p-2.5">
                      <img
                        src={receiptData}
                        alt="Payment receipt preview"
                        className="h-14 w-14 rounded-lg border border-[#E5DFD0] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-medium text-[#292D29]">
                          {receiptName || 'receipt.jpg'}
                        </div>
                        <div className="text-[11px] text-[#244C3A]">
                          {isAm ? 'ለመላክ ዝግጁ ነው' : 'Ready to submit'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setReceiptData(null);
                          setReceiptName(null);
                        }}
                        className="rounded-lg p-1.5 text-[#626862] hover:bg-[#FAF8F2] hover:text-red-700"
                        aria-label="Remove receipt"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#B89552] bg-white/80 px-4 py-3 text-xs font-medium text-[#244C3A] transition hover:bg-white">
                      <Upload className="h-4 w-4" />
                      <span>
                        {isAm ? 'የክፍያ ደረሰኝ ፎቶ ይምረጡ' : 'Choose receipt image'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleReceiptChange}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full cursor-pointer touch-manipulation rounded-xl bg-gradient-to-r from-[#244C3A] to-[#1B3B2D] px-6 py-3.5 text-sm font-semibold text-[#FAF8F2] shadow-sm transition hover:opacity-95 active:scale-[0.99] disabled:opacity-50"
              >
                {submitting
                  ? isAm
                    ? 'በመላክ ላይ...'
                    : 'Submitting...'
                  : isAm
                    ? 'ምዝገባውን ላክ (Submit)'
                    : 'Submit Registration'}
              </button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
