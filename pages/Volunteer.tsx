
import React, { useState } from 'react';
import { 
  ClipboardList, 
  User, 
  Phone, 
  Mail, 
  Wallet, 
  ShieldCheck, 
  Zap, 
  Heart, 
  Globe, 
  ChevronRight, 
  MailQuestion,
  Send,
  Gift,
  HelpCircle
} from 'lucide-react';
import { Hero, Panel, MONO, inputCls, labelCls } from '../components/ui';

interface VolunteerProps {
  userName: string;
}

const Volunteer: React.FC<VolunteerProps> = ({ userName }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    wallet: ''
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleEnrollment = () => {
    const dataString = `
UNIONCOIN HERO ENROLLMENT DATA
------------------------------
Hero Alias: ${userName}
First Name: ${formData.firstName}
Last Name: ${formData.lastName}
Email: ${formData.email}
Phone: ${formData.phone}
Redemption Wallet: ${formData.wallet}
Submission Date: ${new Date().toLocaleString()}
Status: DEPLOYED HERO VANGUARD
    `.trim();

    // 1. Generate text file for download
    const blob = new Blob([dataString], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hero_enrollment_${formData.firstName || 'hero'}.txt`;
    link.click();

    // 2. Open default email app
    const mailto = `mailto:divercityrecords@gmail.com?subject=HERO ENROLLMENT: ${formData.firstName} ${formData.lastName}&body=${encodeURIComponent(dataString)}`;
    window.location.href = mailto;

    alert("Hero data generated and exported. Opening email client for final transmission to Mission Control.");
  };

  return (
    <div className="space-y-4 pb-10">
      <Hero eyebrow={<><Globe className="w-3 h-3" /> Global relief network</>}
        title={<>Become a <span className="gradient-text">Hero</span></>}
        subtitle="Heroes are the backbone of our impact ecosystem. Join local leaders organizing community drives and humanitarian missions."
        right={<div className="flex gap-2"><span className="surface hairline px-3 py-2 text-xs font-bold text-white inline-flex items-center gap-2"><Zap className="w-4 h-4 text-amber-400" /> Impact rewards</span><span className="surface hairline px-3 py-2 text-xs font-bold text-white inline-flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-400" /> Verified status</span></div>} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Panel title="Hero application" icon={<ClipboardList className="w-4 h-4 text-primary" />} meta={`Step ${step} of 2`}>
            <div className="flex gap-1.5 mb-4">{[1, 2].map(n => <div key={n} className={`h-1.5 flex-1 rounded-full ${step >= n ? 'bg-brand' : 'bg-white/10'}`} />)}</div>
            {step === 1 ? (
              <div className="grid gap-4 md:grid-cols-2">
                <Field label="First name" name="firstName" icon={<User />} placeholder="Commander" value={formData.firstName} onChange={handleInputChange} />
                <Field label="Last name" name="lastName" icon={<User />} placeholder="Impact" value={formData.lastName} onChange={handleInputChange} />
                <Field label="Secure email" name="email" icon={<Mail />} placeholder="hero@unioncoin.network" type="email" value={formData.email} onChange={handleInputChange} />
                <Field label="Mobile" name="phone" icon={<Phone />} placeholder="+1 (555) 000-0000" value={formData.phone} onChange={handleInputChange} />
              </div>
            ) : (
              <div className="space-y-4">
                <Field label="Redemption wallet" name="wallet" icon={<Wallet />} placeholder="r... / L..." subText="Address required for UnionCoin rewards and distributions." value={formData.wallet} onChange={handleInputChange} />
                <div className="rounded-xl border border-primary/25 bg-primary/[0.06] p-4 flex items-start gap-3">
                  <MailQuestion className="w-6 h-6 text-primary shrink-0" />
                  <p className="text-xs text-zinc-400 leading-relaxed">Final step exports your details to a local .txt file and opens your email client to notify Mission Control at divercityrecords@gmail.com.</p>
                </div>
              </div>
            )}
            <div className="flex items-center justify-between gap-3 pt-5 mt-5 border-t border-white/[0.06]">
              <span className="text-[11px] text-zinc-500 inline-flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-emerald-400" /> Secure data packet</span>
              <div className="flex gap-2">
                {step > 1 && <button onClick={() => setStep(step - 1)} className="btn-ghost px-5 py-2.5 rounded-xl font-bold text-sm">Back</button>}
                {step === 1
                  ? <button onClick={() => setStep(2)} className="btn-primary px-6 py-2.5 rounded-xl font-extrabold text-sm inline-flex items-center gap-2">Next <ChevronRight className="w-4 h-4" /></button>
                  : <button onClick={handleEnrollment} className="btn-primary px-6 py-2.5 rounded-xl font-extrabold text-sm inline-flex items-center gap-2">Authorize enrollment <Send className="w-4 h-4" /></button>}
              </div>
            </div>
          </Panel>
        </div>
        <div className="space-y-4">
          <Info icon={<Gift className="w-4 h-4 text-primary" />} title="Tiers" items={['Alpha: 500 UC Base', 'Sigma: 1000 UC Lead', 'Omega: 2500+ UC Director']} />
          <Info icon={<Heart className="w-4 h-4 text-rose-400" />} title="Assets" items={['Mission Blueprints', 'Branding Assets', '24/7 Comms Uplink']} />
          <Info icon={<HelpCircle className="w-4 h-4 text-amber-400" />} title="Terms" items={['Verified Status Required', 'Active Contributions', 'Local Drive Organization']} />
        </div>
      </div>
    </div>
  );
};

const Field: React.FC<{ label: string; name: string; icon: React.ReactNode; placeholder: string; type?: string; subText?: string; value: string; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }> = ({ label, name, icon, placeholder, type = 'text', subText, value, onChange }) => (
  <div>
    <label className={labelCls}>{label}</label>
    <div className="relative">
      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 [&>svg]:w-4 [&>svg]:h-4">{icon}</span>
      <input type={type} name={name} placeholder={placeholder} value={value} onChange={onChange} className={`${inputCls} pl-9`} />
    </div>
    {subText && <p className="text-[10px] text-zinc-600 mt-1.5">{subText}</p>}
  </div>
);

const Info: React.FC<{ icon: React.ReactNode; title: string; items: string[] }> = ({ icon, title, items }) => (
  <Panel title={title} icon={icon}>
    <ul className="space-y-2">{items.map((it, i) => <li key={i} className="flex items-center gap-2 text-sm text-zinc-300"><span className="w-1.5 h-1.5 rounded-full bg-brand shrink-0" />{it}</li>)}</ul>
  </Panel>
);

export default Volunteer;
