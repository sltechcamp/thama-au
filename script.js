let templateBase64 = null;
  const requiredUploadIds = ['photoIdentification','visa','policeCheck'];
  ['photoIdentification','visa','policeCheck','other'].forEach(id => {
    document.getElementById(id).addEventListener('change', () => {
      const file = document.getElementById(id).files[0];
      document.getElementById(id+'Name').textContent = file ? file.name : '';
    });
  });
  google.script.run.withSuccessHandler(result => { templateBase64 = result.base64; })
    .withFailureHandler(err => showStatus(err.message || String(err), 'error'))
    .getPdfTemplateBase64();

  function showStatus(message, type) {
    const el = document.getElementById('status'); el.className = 'status '+type; el.textContent = message; el.scrollIntoView({behavior:'smooth',block:'center'});
  }
  function getFields() {
    const form = document.getElementById('employeeForm'); const data = {};
    new FormData(form).forEach((v,k) => { if (typeof v === 'string') data[k] = v.trim(); });
    return data;
  }
  function readFile(file) {
    return new Promise((resolve,reject) => {
      if (!file) return resolve(null);
      const reader = new FileReader(); reader.onload = () => resolve({name:file.name,mimeType:file.type || mimeFromName(file.name),base64:String(reader.result).split(',')[1]});
      reader.onerror = () => reject(new Error('Could not read file: '+file.name)); reader.readAsDataURL(file);
    });
  }
  function mimeFromName(name) { const n=name.toLowerCase(); return n.endsWith('.pdf')?'application/pdf':n.endsWith('.png')?'image/png':'image/jpeg'; }
  function validateFiles() {
    let total=0;
    for (const id of ['photoIdentification','visa','policeCheck','other']) {
      const file=document.getElementById(id).files[0]; if (!file) { if(requiredUploadIds.includes(id)) throw new Error('Please upload the '+id+' document.'); continue; }
      const mime=file.type || mimeFromName(file.name);
      if (!['application/pdf','image/png','image/jpeg'].includes(mime)) throw new Error('Invalid file type for '+file.name+'. Use PDF, PNG, JPG or JPEG.');
      if (file.size > 8*1024*1024) throw new Error(file.name+' is larger than 8 MB.'); total += file.size;
    }
    if(total>24*1024*1024) throw new Error('Combined document size must not exceed 24 MB.');
  }
  async function makeFilledPdf(fields) {
    if (!templateBase64) throw new Error('The PDF template is still loading. Please wait a moment and try again.');
    if (!window.PDFLib) throw new Error('PDF library did not load. Refresh the page and try again.');
    const bytes=Uint8Array.from(atob(templateBase64),c=>c.charCodeAt(0));
    const pdfDoc=await PDFLib.PDFDocument.load(bytes); const form=pdfDoc.getForm();
    const textFields={first_name:'first_name',middle_name:'middle_name',last_name:'last_name',date_of_birth:'date_of_birth',phone_number:'phone_number',email_address:'email_address',address:'address',emergency_name:'emergency_name',relationship:'relationship',emergency_phone:'emergency_phone',emergency_email:'emergency_email',emp_start_date_af_date:'emp_start_date_af_date',tfn:'tfn',residency_status:'residency_status',contractor_name:'contractor_name',account_name:'account_name',bsb:'bsb',account_number:'account_number'};
    Object.keys(textFields).forEach(k=>{ const value=fields[k]||''; if(value){ try{form.getTextField(textFields[k]).setText(value);}catch(e){console.warn('PDF text field skipped: '+k,e);} } });
    ['gender','employment_basis','photo_identification'].forEach(k=>{ if(fields[k]){ try{form.getDropdown(k).select(fields[k]);}catch(e){console.warn('PDF dropdown skipped: '+k,e);} } });
    ['chk_photo_identification','chk_visa','chk_police_checks'].forEach(k=>{try{form.getCheckBox(k).check();}catch(e){console.warn('PDF checkbox skipped: '+k,e);}});
    if(document.getElementById('other').files.length){try{form.getCheckBox('others').check();}catch(e){}}
    form.flatten();
    const out=await pdfDoc.save(); let binary=''; const chunk=0x8000; for(let i=0;i<out.length;i+=chunk) binary+=String.fromCharCode.apply(null,out.subarray(i,i+chunk)); return btoa(binary);
  }
  async function handleSubmit(event) {
    event.preventDefault(); const btn=document.getElementById('submitBtn');
    try {
      const form=document.getElementById('employeeForm'); if(!form.reportValidity()) return;
      validateFiles(); const fields=getFields();
      btn.disabled=true; btn.innerHTML='<span class="spinner"></span>Preparing secure submission…';
      const filledPdfBase64=await makeFilledPdf(fields);
      const files={photoIdentification:await readFile(document.getElementById('photoIdentification').files[0]),visa:await readFile(document.getElementById('visa').files[0]),policeCheck:await readFile(document.getElementById('policeCheck').files[0]),other:await readFile(document.getElementById('other').files[0])};
      btn.innerHTML='<span class="spinner"></span>Submitting registration…';
      google.script.run.withSuccessHandler(showResult).withFailureHandler(err=>{btn.disabled=false;btn.textContent='Submit Registration →';showStatus(err.message||String(err),'error');}).submitEmployee({fields,files,filledPdfBase64});
    } catch(err) { btn.disabled=false;btn.textContent='Submit Registration →';showStatus(err.message||String(err),'error'); }
  }
  function showResult(result) {
    const btn=document.getElementById('submitBtn'); btn.disabled=false;btn.textContent='Submit Registration →';
    if(!result || !result.success){showStatus('Submission failed. Please contact the administrator.','error');return;}
    const box=document.getElementById('status'); box.className='status success';
    box.innerHTML='<strong>Registration completed successfully.</strong><br><span class="result-id"></span><br>'+escapeText(result.message)+'<br><a target="_blank" rel="noopener" href="'+escapeAttr(result.pdfUrl)+'">Open completed PDF</a> &nbsp;·&nbsp; <a target="_blank" rel="noopener" href="'+escapeAttr(result.folderUrl)+'">Open employee folder</a>';
    box.querySelector('.result-id').textContent=result.employeeId;
    document.getElementById('employeeForm').reset(); ['photoIdentification','visa','policeCheck','other'].forEach(id=>document.getElementById(id+'Name').textContent='');
    box.scrollIntoView({behavior:'smooth',block:'center'});
  }
  function escapeText(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function escapeAttr(s){return escapeText(s);}
  function resetForm(){if(confirm('Are you sure you want to reset the form? All unsaved information and selected files will be permanently cleared.')){document.getElementById('employeeForm').reset();['photoIdentification','visa','policeCheck','other'].forEach(id=>document.getElementById(id+'Name').textContent='');document.getElementById('status').className='status';}}
