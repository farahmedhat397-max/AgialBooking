import { useState, useEffect } from "react";

const SHEET_URL = "https://script.google.com/macros/s/AKfycbzk8jk4_bpH_M0WEpqdLkVHmmyffT2-7Pc6ZEZ7qjUmR8YZEtjPTvkGM0HzTskvn2s4/exec";
const WHATSAPP_NUMBER = "+201119947744";

const getImageUrl = (url) => {
  if (!url) return 'https://via.placeholder.com/300x400?text=Doctor';
  try {
    url = String(url).trim();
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
    fetch(SHEET_URL).then(r => r.json()).then(data => setDoctors(data)).catch(()=>{});
  }, []);

  const specialties = [...new Set(doctors.map(d => d.specialty).filter(Boolean))];
  const filteredDoctors = doctors.filter(d => d.specialty === selectedSpecialty);
  const getPrice = () => selectedDoctor?.price?.[nationality] || '';
  const getNote = () => nationality === 'egyInside' ? selectedDoctor?.note : selectedDoctor?.noteEn || selectedDoctor?.note;

  const handleBooking = async () => {
    if (!form.fullName || !form.phone || !form.nationalId || !form.signature || !form.agree) {
      alert('من فضلك أكمل كل البيانات المطلوبة والإقرار');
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
    await fetch(SHEET_URL, {
      method: 'POST',
      body: JSON.stringify({
        specialty: selectedSpecialty,
        doctor: selectedDoctor.name,
        nationality,
        price: getPrice(),
        note: getNote(),
        fullName: form.fullName,
        phone: form.phone,
        email: form.email,
        nationalId: form.nationalId,
        signature: form.signature,
        agree: 'YES',
        receiptBase64,
        receiptType: receipt?.type,
        receiptName: receipt?.name
      })
    });
    setLoading(false);
    const msg = `حجز جديد - ${selectedDoctor.name} - ${form.fullName} - ${form.phone}`;
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, '_blank');
    setStep('done');
  };

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '20px', fontFamily: 'Cairo, sans-serif', direction: 'rtl', background: '#f9f9ff', minHeight: '100vh' }}>
      
      {step === 'specialty' && (
        <>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '20px' }}>
            <div style={{ background: '#1e1b6e', color: '#fff', padding: '10px 22px', borderRadius: '24px', fontWeight: '700', fontSize: '14px' }}>Choose Specialty / اختار التخصص</div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            {specialties.map(s => (
              <button key={s} onClick={() => { setSelectedSpecialty(s); setStep('doctor'); }} style={{ padding: '18px', borderRadius: '12px', border: '1px solid #e6e6f0', background: '#fff', cursor: 'pointer', fontSize: '13px', boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>{s}</button>
            ))}
          </div>
        </>
      )}

      {step === 'doctor' && (
        <>
          <button onClick={() => setStep('specialty')} style={{ marginBottom: '16px', background: 'none', border: 'none', color: '#1e1b6e', cursor: 'pointer' }}>← Back / رجوع</button>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            {filteredDoctors.map(d => (
              <div key={d.key} style={{ background: '#fff', borderRadius: '16px', padding: '10px', boxShadow: '0 4px 12px rgba(0,0,0,0.06)', textAlign: 'center' }}>
                <img src={getImageUrl(d.imageUrl)} alt={d.name} onError={(e)=> e.target.src='https://via.placeholder.com/300x400?text=Doctor'} style={{ width: '100%', height: '220px', objectFit: 'contain', objectPosition: 'center top', backgroundColor: '#f8f8fc', borderRadius: '12px' }} />
                <div style={{ marginTop: '10px', fontWeight: '700', fontSize: '14px', minHeight: '36px' }}>{d.name}</div>
                <div style={{ fontSize: '11px', color: '#666', minHeight: '18px' }}>{d.note?.substring(0,60)}</div>
                <button onClick={() => { setSelectedDoctor(d); setStep('nationality'); }} style={{ marginTop: '10px', width: '100%', padding: '10px', background: '#1e1b6e', color: '#fff', borderRadius: '8px', border: 'none', cursor: 'pointer' }}>اختار / Select</button>
              </div>
            ))}
          </div>
        </>
      )}

      {step === 'nationality' && (
        <>
          <button onClick={() => setStep('doctor')} style={{ marginBottom: '16px', background: 'none', border: 'none', color: '#1e1b6e', cursor: 'pointer' }}>← Back</button>
          <h3 style={{ textAlign: 'center', color: '#1e1b6e' }}>{selectedDoctor?.name}</h3>
          {selectedDoctor?.bio && <div style={{ textAlign: 'center', fontSize: '12px', color: '#666', marginBottom: '16px', background: '#fff', padding: '12px', borderRadius: '10px' }}>{selectedDoctor.bio}</div>}
          <div style={{ display: 'grid', gap: '12px' }}>
            {NATIONALITIES.map(n => (
              <button key={n.key} onClick={() => { setNationality(n.key); setStep('form'); }} style={{ padding: '16px', borderRadius: '12px', border: '1px solid #e0e0ff', background: '#fff', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', fontWeight: '500' }}>
                <span>{n.labelAr} / {n.labelEn}</span>
                <span style={{ fontWeight: '700', color: '#1e1b6e' }}>{selectedDoctor?.price?.[n.key]} EGP</span>
              </button>
            ))}
          </div>
        </>
      )}

      {step === 'form' && (
        <div style={{ background: '#fff', padding: '20px', borderRadius: '16px', boxShadow: '0 4px 12px rgba(0,0,0,0.06)' }}>
          <h3 style={{ textAlign: 'center', color: '#1e1b6e' }}>{selectedDoctor?.name}</h3>
          <div style={{ textAlign: 'center', fontWeight: '700', margin: '8px 0', color: '#1e1b6e' }}>{getPrice()} EGP - {NATIONALITIES.find(n=>n.key===nationality)?.labelAr}</div>
          <div style={{ background: '#f8f8ff', padding: '12px', borderRadius: '8px', fontSize: '12px', marginBottom: '16px', border: '1px solid #eee' }}>{getNote()}</div>

          <div style={{ display: 'grid', gap: '12px' }}>
            <input placeholder="الاسم الكامل / Full Name *" value={form.fullName} onChange={e=>setForm({...form, fullName:e.target.value})} style={{padding:'12px', borderRadius:'8px', border:'1px solid #ddd'}} />
            <input placeholder="رقم الهاتف / Phone *" value={form.phone} onChange={e=>setForm({...form, phone:e.target.value})} style={{padding:'12px', borderRadius:'8px', border:'1px solid #ddd'}} />
            <input placeholder="البريد الإلكتروني / Email" value={form.email} onChange={e=>setForm({...form, email:e.target.value})} style={{padding:'12px', borderRadius:'8px', border:'1px solid #ddd'}} />
            <input placeholder="الرقم القومي / جواز السفر / National ID *" value={form.nationalId} onChange={e=>setForm({...form, nationalId:e.target.value})} style={{padding:'12px', borderRadius:'8px', border:'1px solid #ddd'}} />
            <div>
              <label style={{fontSize:'12px', fontWeight:'600'}}>إيصال الدفع / Payment Receipt</label>
              <input type="file" accept="image/*,application/pdf" onChange={e=>setReceipt(e.target.files[0])} style={{width:'100%', marginTop:'6px'}} />
            </div>
            <input placeholder="التوقيع / Signature *" value={form.signature} onChange={e=>setForm({...form, signature:e.target.value})} style={{padding:'12px', borderRadius:'8px', border:'1px solid #ddd'}} />

            <div style={{ background: '#fffbe6', border: '1px solid #ffe58f', padding: '14px', borderRadius: '10px', fontSize: '12px', lineHeight: '1.7' }}>
              <b>إقرار / Declaration:</b><br/>
              أقر بأن جميع البيانات المدخلة صحيحة وأتحمل المسؤولية الكاملة عنها، وأوافق على شروط الحجز والاستشارة الطبية عن بعد بمستشفى أجيال. تكلفة الاستشارة غير قابلة للاسترداد في حالة عدم الحضور.<br/><br/>
              I declare that all information provided is correct and I take full responsibility for it. I agree to the terms of online consultation at Agial Hospital. Consultation fee is non-refundable in case of no-show.
              <label style={{ display: 'flex', gap: '8px', marginTop: '12px', fontWeight: '700', cursor: 'pointer' }}>
                <input type="checkbox" checked={form.agree} onChange={e=>setForm({...form, agree:e.target.checked})} />
                أوافق على الإقرار / I Agree *
              </label>
            </div>

            <button onClick={handleBooking} disabled={loading} style={{padding:'14px', background:'#1e1b6e', color:'#fff', borderRadius:'10px', border:'none', fontWeight:'700', cursor:'pointer'}}>{loading?'جاري الحفظ...':'تأكيد الحجز / Confirm Booking'}</button>
            <button onClick={()=>setStep('nationality')} style={{padding:'10px', background:'#fff', color:'#1e1b6e', borderRadius:'10px', border:'1px solid #1e1b6e'}}>رجوع / Back</button>
          </div>
        </div>
      )}

      {step === 'done' && <div style={{textAlign:'center', marginTop:'80px'}}><h2>تم الحجز بنجاح ✅</h2><p>Booking Confirmed - سنتواصل معك قريباً</p><button onClick={()=>setStep('specialty')} style={{marginTop:'20px', padding:'12px 24px', background:'#1e1b6e', color:'#fff', borderRadius:'10px', border:'none'}}>حجز جديد</button></div>}
    </div>
  );
}