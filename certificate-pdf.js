(() => {
'use strict';
const green=[24,61,50], sage=[165,181,154], cream=[243,240,230];
function download(r,demo=false){
 const PDF=window.jspdf?.jsPDF;if(!PDF)throw new Error('Biblioteca PDF indisponível.');
 if(!demo&&(!r.verification_code||r.is_revoked))throw new Error('Certificado indisponível.');
 const doc=new PDF({orientation:'landscape',unit:'mm',format:'a4'});
 const name=demo?'Student Name':String(r.student_name||'');
 const title=demo?'English A1 - Beginner':String(r.certificate_title||'').replace(/[—–]/g,'-');
 const minutes=demo?450:Number(r.issued_workload_minutes);
 const lessons=demo?30:Number(r.issued_completed_lessons??r.required_lessons);
 if(!name.trim()||!Number.isFinite(minutes)||minutes<=0||!Number.isInteger(lessons)||lessons<=0)throw new Error('Dados incompletos.');
 const center=(s,y,size,font='helvetica',style='normal',max=250)=>{doc.setFont(font,style);doc.setFontSize(size);doc.setTextColor(...green);while(doc.getTextWidth(s)>max&&size>10)doc.setFontSize(--size);const lines=doc.splitTextToSize(s,max);doc.text(lines,148.5,y,{align:'center'});};
 doc.setFillColor(...cream);doc.rect(0,0,297,210,'F');doc.setDrawColor(...green);doc.setLineWidth(.8);doc.rect(6,6,285,198);doc.setDrawColor(...sage);doc.setLineWidth(.3);doc.rect(9,9,279,192);
 doc.setFillColor(...green);doc.triangle(130,30,143,15,155,30,'F');doc.triangle(145,30,158,13,171,30,'F');
 center('WYOMING.',42,30,'helvetica','bold');center('S C H O O L',49,10);center('CERTIFICATE OF COMPLETION',65,17,'helvetica','bold');center('This certificate is proudly presented to',79,12);
 center(name,98,34,'times','italic',240);doc.line(30,114,267,114);
 center('For successfully completing the Wyoming School English course',124,12);center(title,139,23,'helvetica','bold');center(`${lessons} lessons | ${Math.floor(minutes/60)} hours ${minutes%60} minutes (curricular workload)`,149,11);
 doc.setFillColor(...green);doc.circle(148.5,173,12,'F');doc.setDrawColor(...cream);doc.setLineWidth(1);doc.line(142,173,147,178);doc.line(147,178,155,168);
 doc.setDrawColor(...green);doc.setLineWidth(.3);doc.line(23,177,105,177);doc.line(192,177,274,177);
 doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(...green);doc.text('WYOMING SCHOOL',64,183,{align:'center'});doc.text(demo?'DEMONSTRATION':new Date(r.issued_at).toLocaleDateString('en-GB',{timeZone:'America/Belem'}),233,173,{align:'center'});doc.text('DATE OF ISSUE',233,183,{align:'center'});
 center(demo?'DEMONSTRATION ONLY - NOT VALID':'Certificate ID: '+r.verification_code,194,10,'helvetica','bold');
 if(demo){doc.setTextColor(150,45,45);doc.setFontSize(12);doc.text('SAMPLE / NOT VALID',148.5,57,{align:'center'});}
 // Set the permanent HTTPS verification page before enabling real issuance.
 const configured = ''; // Example: https://your-domain.example/validar.html
 const url = new URL(configured || 'validar.html', window.location.href);
 if(!demo && (!configured || url.protocol !== 'https:')) throw new Error('Configure o endereco definitivo de validacao.');
 if(!demo) url.searchParams.set('code',r.verification_code);
 if(typeof window.qrcode !== 'function') throw new Error('Biblioteca QR indisponivel.');
 const qr=window.qrcode(0,'M');qr.addData(url.href);qr.make();
 const count=qr.getModuleCount(), unit=22/(count+8), x=259, y=12;
 doc.setFillColor(255,255,255);doc.rect(x,y,22,22,'F');doc.setFillColor(0,0,0);
 for(let row=0;row<count;row++)for(let col=0;col<count;col++)if(qr.isDark(row,col))doc.rect(x+(col+4)*unit,y+(row+4)*unit,unit,unit,'F');
 doc.setFont('helvetica','normal');doc.setFontSize(7);doc.setTextColor(...green);doc.text(demo?'DEMO QR':'VERIFY',270,37,{align:'center'});
 doc.save(demo?'wyoming-certificate-demo.pdf':`wyoming-certificate-${r.code}.pdf`);
}
window.WyomingCertificatePDF={download};
})();
