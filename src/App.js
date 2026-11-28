import { useState, useEffect } from "react";

// حطي هنا لينك الـ Deploy الجديد اللي هتاخديه من Apps Script
const SHEET_URL = "https://script.google.com/macros/s/AKfycbzk8jk4_bpH_M0WEpqdLkVHmmyffT2-7Pc6ZEZ7qjUmR8YZEtjPTvkGM0HzTskvn2s4/exec";
const WHATSAPP_NUMBER = "201000000000"; // حطي رقم الواتساب بتاع أجيال

const getImageUrl = (url) => {
  if (!url) return 'https://via.placeholder.com/300x300?text=Doctor';
  try {
    url = String(url).trim();
    if (!url.includes('http')) return 'https://via.placeholder.com/300x300?text=Doctor';
    let id = null;
    if (url.includes('/file/d/')) id = url.split('/file/d/')[1].split('/')[0];
    else if (url.includes('id=')) id = new URL(url).searchParams.get('id');
    else if (url.includes('/d/')) id = url.split('/d/')[1].split('/')[0].split('?')[0];
    if (id) return `https://drive.google.com/thumbnail?id=${id}&sz=w500`;
    return url;
  } catch(e){ return url; }
};

const NATIONALITIES = [
  { key: 'egyInside', labelAr: 'مصري داخل مصر', labelEn: 'Egyptian Inside Egypt' },
  { key: 'egyOutside', labelAr: 'مصري خارج مصر', labelEn: 'Egyptian Outside Egypt' },
  { key: 'arab', labelAr: 'عربي', labelEn: 'Arab' },
  { key: 'foreign', labelAr: 'أجنبي', labelEn: 'Foreign' },
];

export default function App() {
  const [doctors, setDoctors] = useState([]);
  const [step, setStep] = useState('specialty');
  const [selectedSpecialty, setSelectedSpecialty] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [nationality, setNationality] = useState('');
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', nationalId: '', signature: '', agree: false });
  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(SHEET_URL)
      .then(r => r.json())
      .then(data => setDoctors(data))
      .catch(() => setDoctors([]));
  }, []);

  const specialties = [...new Set(doctors.map(d => d.specialty).filter(Boolean))];
  const filteredDoctors = doctors.filter(d => d.specialty === selectedSpecialty);

  const getPrice = (doctor) => {
    if (!nationality || !doctor?.price) return '';
    return doctor.price[nationality] || '';
  };

  const sendAnalytics = (s, doc) => {
    try {
      fetch(SHEET_URL, {
        method: 'POST',
        body: JSON.stringify({
          type: 'analytics',
          step: s,
          specialty: selectedSpecialty,
          doctor: doc?.name || selectedDoctor?.name || '',
          nationality: nationality
        })
      });
    } catch(e){}
  };

  const handleBooking = async () => {
    if (!form.fullName || !form.phone || !form.agree) {
      alert('من فضلك أكمل البيانات المطلوبة');
      return;
    }
    setLoading(true);
    let receiptBase64 = null;
    if (receipt) {
      receiptBase64 = await new Promise(res => {
        const reader = new FileReader();
        reader.onload = () => res(reader.result.split(',')[1]);
        reader.readAsDataURL(receipt);
      });
    }
    const payload = {
      specialty: selectedSpecialty,
      doctor: selectedDoctor.name,
      nationality,
      price: getPrice(selectedDoctor),
      note: selectedDoctor.note,
      fullName: form.fullName,
      phone: form.phone,
      email: form.email,
      nationalId: form.nationalId,
      signature: form.signature,
      agree: form.agree ? 'YES' : 'NO',
      receiptBase64,
      receiptType: receipt?.type || 'image/jpeg',
      receiptName: receipt?.name || 'receipt.jpg'
    };
    await fetch(SHEET_URL, { method: 'POST', body: JSON.stringify(payload) });
    setLoading(false);
    const msg = `حجز جديد:%0Aالتخصص: ${selectedSpecialty}%0Aالدكتور: ${selectedDoctor.name}%0Aالجنسية: ${nationality}%0Aالسعر: ${getPrice(selectedDoctor)}%0Aالاسم: ${form.fullName}%0Aالهاتف: ${form.phone}`;
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${msg}`, '_blank');
    setStep('done');
  };

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '20px', fontFamily: 'Cairo, sans-serif', direction: 'rtl' }}>
      {step === 'specialty' && (
        <>
          <h2 style={{ textAlign: 'center', background: '#1e1b6e', color: '#fff', padding: '12px', borderRadius: '24px', display: 'inline-block' }}>اختار التخصص / Choose Specialty</h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginTop: '20px' }}>
            {specialties.map(s => (
              <button key={s} onClick={() => { setSelectedSpecialty(s); setStep('doctor'); sendAnalytics('specialty', {name: s}); }} style={{ padding: '20px', borderRadius: '12px', border: '1px solid #ddd', background: '#fff', cursor: 'pointer', fontSize: '16px' }}>{s}</button>
            ))}
          </div>
        </>
      )}

      {step === 'doctor' && (
        <>
          <h2 style={{ textAlign: 'center' }}>{selectedSpecialty}</h2>
          <button onClick={() => setStep('specialty')} style={{ marginBottom: '12px', background: 'none', border: 'none', color: '#1e1b6e', cursor: 'pointer' }}>← رجوع / Back</button>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            {filteredDoctors.map(d => (
              <div key={d.key} style={{ background: '#fff', borderRadius: '16px', padding: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.08)', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: '100%', height: '220px', backgroundColor: '#f8fafc', borderRadius: '12px', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', overflow: 'hidden' }}>
                  <img
                    src={getImageUrl(d.imageUrl)}
                    alt={d.name}
                    onError={(e) => { e.target.src = 'https://via.placeholder.com/300x400?text=Doctor'; e.target.style.objectFit = 'contain'; }}
                    style={{ width: '100%', height: '100%', objectFit: 'contain', objectPosition: 'center top' }}
                  />
                </div>
                <div style={{ marginTop: '12px', fontWeight: '700', textAlign: 'center', fontSize: '15px', minHeight: '40px' }}>{d.name}</div>
                <button onClick={() => { setSelectedDoctor(d); setStep('nationality'); sendAnalytics('doctor', d); }} style={{ marginTop: '10px', width: '100%', padding: '12px', background: '#1e1b6e', color: '#fff', borderRadius: '10px', border: 'none', cursor: 'pointer', fontWeight: '600' }}>اختار / Select</button>
              </div>
            ))}
          </div>
        </>
      )}

      {step === 'nationality' && (
        <>
          <h2 style={{ textAlign: 'center' }}>{selectedDoctor?.name}</h2>
          <button onClick={() => setStep('doctor')} style={{ marginBottom: '12px', background: 'none', border: 'none', color: '#1e1b6e', cursor: 'pointer' }}>← رجوع / Back</button>
          <div style={{ display: 'grid', gap: '12px', marginTop: '20px' }}>
            {NATIONALITIES.map(n => (
              <button key={n.key} onClick={() => { setNationality(n.key); setStep('form'); sendAnalytics('nationality_' + n.key, selectedDoctor); }} style={{ padding: '16px', borderRadius: '12px', border: '1px solid #ddd', background: '#fff', display: 'flex', justifyContent: 'space-between', cursor: 'pointer' }}>
                <span>{n.labelAr} / {n.labelEn}</span>
                <span style={{ fontWeight: '700' }}>{selectedDoctor?.price?.[n.key] || ''} </span>
              </button>
            ))}
          </div>
        </>
      )}

      {step === 'form' && (
        <>
          <h3 style={{ textAlign: 'center' }}>بيانات الحجز - {selectedDoctor?.name} - {getPrice(selectedDoctor)}</h3>
          <div style={{ display: 'grid', gap: '12px', marginTop: '20px', background: '#fff', padding: '20px', borderRadius: '16px' }}>
            <input placeholder="الاسم الكامل / Full Name" value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #ddd' }} />
            <input placeholder="رقم الهاتف / Phone" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #ddd' }} />
            <input placeholder="البريد الالكتروني / Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #ddd' }} />
            <input placeholder="الرقم القومي / جواز السفر" value={form.nationalId} onChange={e => setForm({ ...form, nationalId: e.target.value })} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #ddd' }} />
            <input type="file" accept="image/*" onChange={e => setReceipt(e.target.files[0])} style={{ padding: '12px' }} />
            <input placeholder="التوقيع / Signature" value={form.signature} onChange={e => setForm({ ...form, signature: e.target.value })} style={{ padding: '12px', borderRadius: '8px', border: '1px solid #ddd' }} />
            <label style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
              <input type="checkbox" checked={form.agree} onChange={e => setForm({ ...form, agree: e.target.checked })} /> أوافق على الشروط
            </label>
            <button onClick={handleBooking} disabled={loading} style={{ padding: '14px', background: '#1e1b6e', color: '#fff', borderRadius: '10px', border: 'none', cursor: 'pointer', fontWeight: '700' }}>{loading ? 'جاري الحفظ...' : 'تأكيد الحجز / Confirm'}</button>
          </div>
        </>
      )}

      {step === 'done' && <h2 style={{ textAlign: 'center', marginTop: '50px' }}>تم الحجز بنجاح ✅<br/>Booking Confirmed</h2>}
    </div>
  );
}