// Health Canada, Dietary Reference Intakes, EER equations for adults aged 19+.
// https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/equations-estimate-energy-requirement.html
const equations={
 Male:[[753.07,-10.83,6.50,14.10],[581.47,-10.83,8.30,14.94],[1004.82,-10.83,6.52,15.91],[-517.88,-10.83,15.61,19.11]],
 Female:[[584.90,-7.01,5.72,11.71],[575.77,-7.01,6.60,12.14],[710.25,-7.01,6.54,12.34],[511.83,-7.01,9.07,12.56]]
};
export const activity=['Inactive','Low active','Active','Very active'];
export const goals=['Bulk','Maintain','Cut'];
export const targetKey=id=>'arise:targets:v1:'+id;
const amount=x=>/^\d{1,3}([.,]\d{1,2})?$/.test(String(x).trim())?Number(String(x).trim().replace(',','.')):NaN;
export function detailsError(p){
 const h=amount(p.height),w=amount(p.weight),age=amount(p.age);
 if(!(h>=100&&h<=250&&w>=30&&w<=350&&Number.isInteger(age)&&age<=110))return 'Check your height in cm, weight in kg and age in whole years.';
 if(age<19)return 'This calculator is for ages 19 and up. You can log food without a target.';
 if(!['Male','Female'].includes(p.sex))return 'Choose the sex used for the equation.';
 return '';
}
export function estimate(p){
 const issue=detailsError(p);
 if(issue)return {issue};
 const h=amount(p.height),w=amount(p.weight),age=amount(p.age);
 const i=activity.indexOf(p.activity);
 if(i<0||!goals.includes(p.goal))return {issue:'Choose your goal and usual activity.'};
 const bmi=w/(h/100)**2;
 const blocked='An automatic goal may not be suitable. Log without a goal and ask a registered dietitian for an individual estimate.';
 if(bmi<18.5||bmi>50||(p.goal==='Cut'&&(bmi<21||age<20)))return {issue:blocked};
 const [base,a,b,c]=equations[p.sex][i];
 const maintenance=Math.round(base+a*age+b*h+c*w);
 // Product defaults only. Do not add exercise calories to an activity-adjusted estimate.
 const offset=p.goal==='Bulk'?Math.min(300,Math.round(maintenance*.08)):p.goal==='Cut'?-Math.min(250,Math.round(maintenance*.05)):0;
 const kcal=maintenance+offset;
 if(kcal<1500||kcal>6000||(p.goal==='Cut'&&kcal<1800))return {issue:blocked};
 return {maintenance,kcal,offset};
}
export function setPlan(plan,date,form){
 const target=form?estimate(form).kcal:null;
 if(form&&!target)throw Error('Invalid target');
 const history={...(plan?.history||{}),[date]:target};
 return {history,form};
}
export function forDay(plan,date){
 const key=Object.keys(plan?.history||{}).filter(k=>k<=date).sort().at(-1);
 return key?plan.history[key]:null;
}
