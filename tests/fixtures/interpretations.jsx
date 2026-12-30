import React, {useState} from 'react';
import {createRoot} from 'react-dom/client';
import PatientInterpretation from '../../src/components/common/PatientInterpretation';
import ReportDocument from '../../src/components/reports/ReportDocument';
import {createReportPdf} from '../../src/utils/reportPdf';
import {safeHtml} from '../../src/utils/interpretationHtml';
import ResultForm from '../../src/components/results/ResultForm';
import {AppContext} from '../../src/context/AppContext';
import '../../src/styles.css';
import '../../src/demo-theme.css';
import '../../src/dey-brand.css';
import '../../src/workspace-theme.css';

const original={reportItemId:'note',parameterDefId:'template',bookedServiceId:'service',
  name:'Interpretation',parentPanelName:'Synthetic investigation',parameterType:'interpretation',
  value:'Legacy plain text\nSecond line',contentFormat:'plain',needsReview:true,showTextRemark:true};
const resultReport={id:'synthetic-report',backendId:'synthetic-report',number:'SYNTHETIC-ENTRY',version:1,status:'Draft',
  bookedServices:[{serviceId:'service',bookableTestId:'investigation',name:'Synthetic investigation',parameterDefIds:['observation','template']}],
  tests:[{reportItemId:'observation',parameterDefId:'observation',bookedServiceId:'service',name:'Synthetic observation',value:'5',unit:'g/dL',range:'1 - 20',inputType:'numeric'},
    {...original,value:'<p>Saved master paragraph</p><table><tr><th>Sample</th><th>Comment</th></tr><tr><td>Synthetic</td><td>Template</td></tr></table>',contentFormat:'html'}]};
const context={testGroups:[],currentUser:{role:'pathologist'},reorderReportTests:async()=>{},syncSavedReport:()=>{}};
function Fixture() {
  const [row,setRow]=useState(original);
  const [changes,setChanges]=useState(0);
  const [disabled,setDisabled]=useState(false);
  const [report,setReport]=useState(null);
  const [without,setWithout]=useState(false);
  const [tick,setTick]=useState(0);
  const [resultEntry,setResultEntry]=useState(false);
  window.verification={
    safeHtml,
    resultEntry:setResultEntry,
    row:()=>row,
    reset:(value,contentFormat='html')=>{setRow({...original,value,contentFormat});setChanges(0);},
    disabled:setDisabled,
    refresh:()=>setTick(tick+1),
    report:(html,withoutLetterhead=false,format='html')=>{
      setWithout(withoutLetterhead);
      setReport({number:'SYNTHETIC-TEST',reportedOn:'26/12/2026',status:'Final',
        finalResultIds:['observation','note'],
        bookedServices:[{serviceId:'service',name:'Synthetic investigation',categoryName:'Software verification',parameterDefIds:['observation','template']}],
        tests:[{reportItemId:'observation',bookedServiceId:'service',parameterDefId:'observation',name:'Synthetic observation',value:'5',unit:'g/dL',range:'1 - 20'},
          {...original,value:html,contentFormat:format,needsReview:false}]});
    },
    pdf:async()=>{
      const blob=await createReportPdf(document.querySelector('#report .report-stack'));
      return Array.from(new Uint8Array(await blob.arrayBuffer()));
    },
  };
  return <>
    <section id="entry" style={{maxWidth:1000,margin:20}}>
      <PatientInterpretation row={row} disabled={disabled} canManage={false}
        onSavePatient={async value=>value} update={fields=>{setRow(prev=>({...prev,...fields}));setChanges(n=>n+1);}}/>
      <output id="changes">{changes}</output><output id="tick">{tick}</output>
    </section>
    <section id="report">{report && <ReportDocument report={report} testGroups={[]}
      patient={{id:'SYNTHETIC',name:'Synthetic Patient - Software Test',age:30,gender:'Male',reference:'Self'}}
      withoutLetterhead={without} pdfExport/>}</section>
    {resultEntry && <section id="result-entry"><AppContext.Provider value={context}>
      <ResultForm report={resultReport} patient={{name:'Synthetic Patient',age:30,gender:'Male'}} onFinalise={()=>{window.unexpectedFinalization=true;}}/>
    </AppContext.Provider></section>}
  </>;
}
createRoot(document.getElementById('root')).render(<React.StrictMode><Fixture/></React.StrictMode>);
