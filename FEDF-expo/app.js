// Simple client-side personalized nutrition + adaptive guidance
(function(){
  // Theme toggle: persist preference
  const themeBtn = document.getElementById('themeToggle');
  function applyTheme(name){
    if(name === 'dark') document.body.classList.add('dark');
    else document.body.classList.remove('dark');
    localStorage.setItem('pn_theme', name);
    if(themeBtn) themeBtn.textContent = name === 'dark' ? '☀️ Light' : '🌙 Dark';
  }
  const savedTheme = localStorage.getItem('pn_theme') || 'light';
  applyTheme(savedTheme);
  if(themeBtn) themeBtn.addEventListener('click', ()=> applyTheme(document.body.classList.contains('dark') ? 'light' : 'dark'));

  const els = {
    form: document.getElementById('profileForm'),
    age: document.getElementById('age'),
    sex: document.getElementById('sex'),
    height: document.getElementById('height'),
    weight: document.getElementById('weight'),
    activity: document.getElementById('activity'),
    goal: document.getElementById('goal'),
    prefs: document.getElementById('prefs'),
    calories: document.getElementById('calories'),
    protein: document.getElementById('protein'),
    carbs: document.getElementById('carbs'),
    fat: document.getElementById('fat'),
    barProtein: document.getElementById('barProtein'),
    barCarbs: document.getElementById('barCarbs'),
    barFat: document.getElementById('barFat'),
    meals: document.getElementById('meals'),
    budgetMeals: document.getElementById('budgetMeals'),
    tips: document.getElementById('tips'),
    saveBtn: document.getElementById('saveBtn'),
    loadBtn: document.getElementById('loadBtn')
  };

  function bmrMifflin(weight, height, age, sex){
    // Mifflin-St Jeor
    const s = sex === 'male' ? 5 : (sex === 'female' ? -161 : -78);
    return (10 * weight) + (6.25 * height) - (5 * age) + s;
  }

  function compute(profile){
    // Basal metabolic rate * activity
    const bmr = bmrMifflin(profile.weight, profile.height, profile.age, profile.sex);
    let tdee = Math.round(bmr * profile.activity);

    // adjust by goal
    if(profile.goal === 'lose') tdee = Math.round(tdee * 0.82);
    if(profile.goal === 'gain') tdee = Math.round(tdee * 1.12);

    // Macronutrient split (protein g by weight, fat % of calories, rest carbs)
    const protein_g = Math.round(profile.weight * 1.6); // default 1.6 g/kg
    const fat_kcal = Math.round(tdee * 0.25); // 25% calories from fat
    const fat_g = Math.round(fat_kcal / 9);
    const protein_kcal = protein_g * 4;
    const carbs_kcal = Math.max(0, tdee - protein_kcal - fat_kcal);
    const carbs_g = Math.round(carbs_kcal / 4);

    return {tdee, protein_g, carbs_g, fat_g, split: {protein_kcal, carbs_kcal, fat_kcal}};
  }

  function sampleMeals(profile, totals){
    // Simple rule-based sample suggestions that consider preferences keywords
    const prefs = (profile.prefs || '').toLowerCase();
    const vegan = prefs.includes('vegan');
    const vegetarian = prefs.includes('veg') || prefs.includes('vegetarian');
    const glutenFree = prefs.includes('gluten');

    const meals = [];
    // breakfast
    meals.push(vegan ? 'Oat porridge with almond milk, banana and seeds' : 'Greek yogurt, berries and oats');
    // lunch
    meals.push(glutenFree ? 'Grilled chicken salad with quinoa and mixed veg' : 'Quinoa bowl with chicken, greens and dressing');
    // snack
    meals.push(vegetarian ? 'Hummus and veggie sticks' : 'Handful of nuts and an apple');
    // dinner
    meals.push(vegan ? 'Lentil curry with brown rice and spinach' : 'Baked salmon, sweet potato and steamed broccoli');

    // provide rough portion hints based on totals
    meals.push(`Aim for protein ≈ ${totals.protein_g} g today (spread across meals)`);
    return meals;
  }

  function budgetMeals(profile, totals){
    // Budget-friendly, economical meal options
    const prefs = (profile.prefs || '').toLowerCase();
    const vegan = prefs.includes('vegan');
    const vegetarian = prefs.includes('veg') || prefs.includes('vegetarian');

    const meals = [];
    // breakfast
    meals.push(vegan ? 'Oatmeal with peanut butter and banana' : 'Scrambled eggs with toast and jam');
    // lunch
    meals.push(vegetarian ? 'Lentil soup with bread' : 'Rice and beans with sautéed onions');
    // snack
    meals.push('Popcorn or banana');
    // dinner
    meals.push(vegan ? 'Chickpea curry with rice' : 'Ground meat tacos with lettuce wrap');
    meals.push('Budget tip: Buy in bulk, seasonal produce, and frozen items');

    return meals;
  }

  function adaptiveTips(profile, totals){
    const tips = [];
    const bmi = profile.weight / ((profile.height/100)*(profile.height/100));
    const prefs = (profile.prefs || '').toLowerCase();
    
    // Goal-based tips
    if(profile.goal === 'lose'){
      tips.push(`💪 Weight Loss: Create a ${Math.round(totals.tdee * 0.2)} kcal daily deficit (20%) for sustainable 0.5 kg/week loss.`);
      tips.push('📊 Track consistently — even a 3-week food diary helps identify patterns and hidden calories.');
      tips.push('💧 Drink 2–3L water daily; often thirst masquerades as hunger.');
      tips.push('🏃 Combine cardio (walking, cycling) with strength training to preserve muscle.');
    } else if(profile.goal === 'gain'){
      tips.push(`🥇 Muscle Gain: Aim for a ${Math.round(totals.tdee * 0.1)}–${Math.round(totals.tdee * 0.15)} kcal surplus (10–15% above TDEE).`);
      tips.push(`🍗 Prioritise ${totals.protein_g} g protein daily; split across 4–5 meals for optimal muscle synthesis.`);
      tips.push('🏋️ Progressive resistance training 4–5 days/week is essential; progressively increase weight or reps.');
      tips.push('😴 Aim for 7–9 hours sleep nightly — crucial for recovery and muscle growth.');
    } else {
      tips.push(`⚖️ Maintenance: Your target is ~${totals.tdee} kcal/day. Monitor body composition over 4-week cycles.`);
      tips.push('🎯 Adjust by ±200 kcal if weight drifts; aim for gradual, sustainable changes.');
    }
    
    // Age-specific tips
    if(profile.age < 20) tips.push('🧠 Young metabolism is high — ensure adequate calcium (1000 mg) and vitamin D for bone density.');
    else if(profile.age >= 20 && profile.age < 40) tips.push('🔋 Peak performance years — balance training intensity with recovery and nutrition.');
    else if(profile.age >= 40 && profile.age < 60) tips.push('⚡ Maintain strength training 3–4 days/week to slow muscle loss (sarcopenia) and support bone health.');
    else tips.push('💙 Age 60+: Prioritise protein (1.2–1.4 g/kg), vitamin D, B12, and strength training to maintain independence.');
    
    // BMI-based tips
    if(bmi < 18.5) tips.push('⚠️ Underweight: Consider gradual calorie increase and nutrient-dense foods; consult a doctor if unintentional.');
    else if(bmi >= 18.5 && bmi < 25) tips.push('✅ Healthy weight range — maintain current habits and focus on fitness.');
    else if(bmi >= 25 && bmi < 30) tips.push('📈 Overweight: Gentle deficit + regular exercise can reverse health markers in 8–12 weeks.');
    else if(bmi >= 30 && bmi < 35) tips.push('🎯 Obesity Grade I: Start with 5–10% weight loss; combine diet, cardio, and strength training.');
    else tips.push('⚠️ Obesity Grade II+: Professional support (doctor, dietitian) strongly recommended for safe, sustainable change.');
    
    // Activity-based tips
    if(profile.activity <= 1.2) tips.push('🚶 Low activity: Add 30 min moderate-intensity activity (brisk walk, cycling) most days for cardiovascular health.');
    else if(profile.activity <= 1.55) tips.push('🏃 Moderate activity: Maintain current routine; progressive overload in workouts yields better results.');
    else if(profile.activity > 1.55) tips.push(`⚡ High activity: Fuel workouts strategically — eat carbs 1–2 hours pre-exercise and protein post-workout.`);
    
    // Dietary preference tips
    if(prefs.includes('vegan')){
      tips.push('🌱 Vegan: Combine legumes + grains (beans+rice, lentils+quinoa) for complete proteins; supplement B12, D, iron.');
      tips.push('🥜 Include nuts, seeds, soy, and fortified foods to meet calorie and micronutrient targets.');
    }
    if(prefs.includes('vegetarian') && !prefs.includes('vegan')){
      tips.push('🥚 Vegetarian: Eggs, Greek yogurt, cottage cheese, and legumes are excellent protein sources.');
    }
    if(prefs.includes('gluten')){
      tips.push('🌾 Gluten-free: Choose whole grains (rice, oats, quinoa, corn) and verify labels; many GF products lack fiber.');
    }
    if(prefs.includes('keto')){
      tips.push('⚡ Keto: Monitor electrolytes (sodium, potassium, magnesium) and stay hydrated; ketogenic adaptation takes 2–4 weeks.');
    }
    if(prefs.includes('dairy')){
      tips.push('🥛 Dairy-free: Use fortified plant-based milks; ensure adequate calcium (leafy greens, fortified products, supplements).');
    }
    
    // Macro balance tips
    if(totals.tdee < 1400) tips.push('⚠️ Very low calorie intake: Ensure micronutrient density and consult a healthcare provider; risk of deficiency.');
    if(totals.tdee > 3500) tips.push('🍽️ High calorie target: Spread meals evenly; use higher-calorie, nutrient-dense foods (nuts, oils, avocado).');
    
    // General wellness
    tips.push('📅 Consistency beats perfection — aim for 80% adherence; flexibility prevents burnout.');
    tips.push('📱 Re-assess every 4–6 weeks based on energy, performance, and body changes; adjust calories as needed.');
    
    return tips;
  }

  function renderResults(profile){
    const totals = compute(profile);
    // subtle animated counters
    animateCount(els.calories, totals.tdee, ' kcal', 600);
    animateCount(els.protein, totals.protein_g, '', 500);
    animateCount(els.carbs, totals.carbs_g, '', 500);
    animateCount(els.fat, totals.fat_g, '', 500);

    // update bars (percentage of calories)
    const proteinPct = Math.round((totals.split.protein_kcal / totals.tdee) * 100);
    const carbsPct = Math.round((totals.split.carbs_kcal / totals.tdee) * 100);
    const fatPct = Math.round((totals.split.fat_kcal / totals.tdee) * 100);
    els.barProtein.style.width = Math.max(2, proteinPct) + '%';
    els.barCarbs.style.width = Math.max(2, carbsPct) + '%';
    els.barFat.style.width = Math.max(2, fatPct) + '%';

    // meals and tips
    const meals = sampleMeals(profile, totals);
    els.meals.innerHTML = meals.map(m => `<li>${m}</li>`).join('');
    const budget = budgetMeals(profile, totals);
    els.budgetMeals.innerHTML = budget.map(m => `<li>${m}</li>`).join('');
    const tips = adaptiveTips(profile, totals);
    els.tips.innerHTML = tips.map(t => `<li>${t}</li>`).join('');
    // gentle stagger on new entries
    requestAnimationFrame(()=>{
      document.querySelectorAll('.meal-plan li, .budget-meals li, .adaptive li').forEach((el,i)=>{
        el.style.opacity = 0; el.style.transform = 'translateY(4px)';
        setTimeout(()=>{ el.style.transition = 'opacity .32s ease, transform .32s ease'; el.style.opacity=1; el.style.transform='none' }, 60*i);
      });
    });
  }

  // Simple numeric animation helper
  function animateCount(node, target, suffix='', duration=600){
    if(!node) return;
    const start = Number(node.getAttribute('data-last') || 0);
    const end = Number(target);
    const diff = end - start;
    const startTime = performance.now();
    node.classList.add('stat-num');
    function frame(now){
      const t = Math.min(1, (now - startTime)/duration);
      // smooth ease-out
      const eased = 1 - Math.pow(1-t,3);
      const value = Math.round(start + diff*eased);
      node.textContent = value + suffix;
      if(t < 1) requestAnimationFrame(frame);
      else node.setAttribute('data-last', String(end));
    }
    requestAnimationFrame(frame);
  }

  function getProfileFromForm(){
    return {
      age: Number(els.age.value) || 30,
      sex: els.sex.value,
      height: Number(els.height.value) || 170,
      weight: Number(els.weight.value) || 70,
      activity: Number(els.activity.value) || 1.375,
      goal: els.goal.value || 'maintain',
      prefs: els.prefs.value || ''
    };
  }

  function setFormFromProfile(p){
    els.age.value = p.age; els.sex.value = p.sex; els.height.value = p.height;
    els.weight.value = p.weight; els.activity.value = p.activity; els.goal.value = p.goal;
    els.prefs.value = p.prefs || '';
  }

  // Events
  els.form.addEventListener('submit', function(e){
    e.preventDefault();
    const profile = getProfileFromForm();
    renderResults(profile);
  });


  els.saveBtn.addEventListener('click', ()=>{
    const profile = getProfileFromForm();
    localStorage.setItem('pn_profile', JSON.stringify(profile));
    alert('Profile saved to local storage.');
  });

  els.loadBtn.addEventListener('click', ()=>{
    const raw = localStorage.getItem('pn_profile');
    if(!raw){ alert('No saved profile.'); return; }
    const p = JSON.parse(raw);
    setFormFromProfile(p);
    renderResults(p);
  });

  // Initialize with default or saved
  const saved = localStorage.getItem('pn_profile');
  if(saved){
    const p = JSON.parse(saved);
    setFormFromProfile(p);
    renderResults(p);
  } else {
    // sample defaults
    const defaults = {age:30,sex:'male',height:175,weight:75,activity:1.55,goal:'maintain',prefs:''};
    setFormFromProfile(defaults);
    renderResults(defaults);
  }

})();
