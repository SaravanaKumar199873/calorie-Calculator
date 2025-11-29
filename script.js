// Mobile optimizations
(function() {
    // Prevent double-tap zoom on buttons
    let lastTouchEnd = 0;
    document.addEventListener('touchend', function(event) {
        const now = Date.now();
        if (now - lastTouchEnd <= 300) {
            event.preventDefault();
        }
        lastTouchEnd = now;
    }, false);
    
    // Prevent zoom on input focus (iOS)
    const inputs = document.querySelectorAll('input[type="number"], select');
    inputs.forEach(input => {
        if (/iPhone|iPad|iPod/i.test(navigator.userAgent)) {
            input.addEventListener('focus', function() {
                const viewport = document.querySelector('meta[name="viewport"]');
                if (viewport) {
                    viewport.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
                }
            });
            
            input.addEventListener('blur', function() {
                const viewport = document.querySelector('meta[name="viewport"]');
                if (viewport) {
                    viewport.setAttribute('content', 'width=device-width, initial-scale=1.0, maximum-scale=5.0, user-scalable=yes');
                }
            });
        }
    });
    
    // Smooth scroll polyfill for older mobile browsers
    if (!('scrollBehavior' in document.documentElement.style)) {
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/gh/cferdinandi/smooth-scroll@15/dist/smooth-scroll.polyfills.min.js';
        document.head.appendChild(script);
    }
})();

// Initialize form state on page load
document.addEventListener('DOMContentLoaded', function() {
    const goalType = document.getElementById('goalType').value;
    if (goalType === 'maintenance') {
        document.getElementById('goalAmountGroup').style.display = 'none';
        document.getElementById('goal').removeAttribute('required');
    }
    
    // Optimize animations for mobile
    if (window.matchMedia('(max-width: 768px)').matches) {
        document.body.style.willChange = 'auto';
    }
});

// Handle goal type change to show/hide goal amount field
document.getElementById('goalType').addEventListener('change', function() {
    const goalType = this.value;
    const goalAmountGroup = document.getElementById('goalAmountGroup');
    const goalSelect = document.getElementById('goal');
    
    if (goalType === 'maintenance') {
        goalAmountGroup.style.display = 'none';
        goalSelect.removeAttribute('required');
    } else {
        goalAmountGroup.style.display = 'block';
        goalSelect.setAttribute('required', 'required');
        if (goalType === 'loss') {
            document.getElementById('goalLabel').textContent = 'Weight Loss Goal (per week)';
            // Set default to weight loss options
            goalSelect.innerHTML = `
                <option value="0.5">0.5 kg (1.1 lbs) - Slow & steady</option>
                <option value="0.75">0.75 kg (1.65 lbs) - Moderate</option>
                <option value="1" selected>1 kg (2.2 lbs) - Recommended</option>
                <option value="1.5">1.5 kg (3.3 lbs) - Aggressive</option>
            `;
        } else if (goalType === 'gain') {
            document.getElementById('goalLabel').textContent = 'Weight Gain Goal (per week)';
            // Set default to weight gain options
            goalSelect.innerHTML = `
                <option value="0.25">0.25 kg (0.55 lbs) - Slow & steady</option>
                <option value="0.5" selected>0.5 kg (1.1 lbs) - Recommended</option>
                <option value="0.75">0.75 kg (1.65 lbs) - Moderate</option>
                <option value="1">1 kg (2.2 lbs) - Aggressive</option>
            `;
        }
    }
});

document.getElementById('calculatorForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    // Get form values
    const weight = parseFloat(document.getElementById('weight').value);
    const height = parseFloat(document.getElementById('height').value);
    const age = parseInt(document.getElementById('age').value);
    const gender = document.getElementById('gender').value;
    const activityLevel = parseFloat(document.getElementById('activity').value);
    const goalType = document.getElementById('goalType').value;
    const goalAmount = goalType !== 'maintenance' ? parseFloat(document.getElementById('goal').value) : 0;
    
    // Calculate BMR using Mifflin-St Jeor Equation
    let bmr;
    if (gender === 'male') {
        bmr = 10 * weight + 6.25 * height - 5 * age + 5;
    } else {
        bmr = 10 * weight + 6.25 * height - 5 * age - 161;
    }
    
    // Calculate TDEE (Total Daily Energy Expenditure)
    const tdee = bmr * activityLevel;
    
    let dailyCalories;
    let changeTarget;
    let changeTargetLabel;
    let dailyCaloriesLabel;
    let infoText;
    const infoBox = document.getElementById('infoBox');
    const changeTargetItem = document.getElementById('changeTargetItem');
    const minCalories = gender === 'male' ? 1500 : 1200;
    
    if (goalType === 'maintenance') {
        // Maintenance: calories = TDEE
        dailyCalories = Math.round(tdee);
        changeTargetItem.style.display = 'none';
        dailyCaloriesLabel = 'Daily Calorie Intake for Maintenance:';
        infoText = `
            <p><strong>Maintenance Calories:</strong> To maintain your current weight, you should consume approximately <strong>${dailyCalories} calories per day</strong>.</p>
            <p>This is based on your Total Daily Energy Expenditure (TDEE), which accounts for your basal metabolic rate and activity level.</p>
            <p>Monitor your weight over time and adjust if needed, as individual metabolism can vary.</p>
        `;
        infoBox.style.background = '#d1ecf1';
        infoBox.style.borderLeftColor = '#0c5460';
    } else if (goalType === 'loss') {
        // Weight Loss: calories = TDEE - deficit
        // 1 kg of fat = approximately 7700 calories
        const weeklyDeficit = goalAmount * 7700;
        const dailyDeficit = weeklyDeficit / 7;
        dailyCalories = Math.round(tdee - dailyDeficit);
        const safeDailyCalories = Math.max(dailyCalories, minCalories);
        
        changeTarget = Math.round(dailyDeficit);
        changeTargetLabel = 'Calorie Deficit Target:';
        dailyCaloriesLabel = 'Daily Calorie Intake for Weight Loss:';
        changeTargetItem.style.display = 'flex';
        
        if (dailyCalories < minCalories) {
            infoText = `
                <p><strong>Warning:</strong> Your calculated daily calorie intake (${dailyCalories} calories) is below the recommended minimum of ${minCalories} calories per day.</p>
                <p>For safety, we recommend consuming at least <strong>${safeDailyCalories} calories per day</strong>. This may result in slower weight loss, but it's safer for your health.</p>
                <p>Consider reducing your weight loss goal or increasing your activity level for a more sustainable approach.</p>
            `;
            infoBox.style.background = '#f8d7da';
            infoBox.style.borderLeftColor = '#dc3545';
            dailyCalories = safeDailyCalories;
        } else {
            infoText = `
                <p><strong>Weight Loss Plan:</strong> To lose <strong>${goalAmount} kg</strong> per week, you need a deficit of approximately <strong>${Math.round(weeklyDeficit)}</strong> calories per week, which equals <strong>${Math.round(dailyDeficit)}</strong> calories per day.</p>
                <p>It's recommended not to go below 1200 calories per day for women and 1500 calories per day for men without medical supervision.</p>
                <p>Combine this calorie target with regular exercise and a balanced diet for best results.</p>
            `;
            infoBox.style.background = '#fff3cd';
            infoBox.style.borderLeftColor = '#ffc107';
        }
    } else if (goalType === 'gain') {
        // Weight Gain: calories = TDEE + surplus
        // 1 kg of muscle/fat = approximately 7700 calories
        const weeklySurplus = goalAmount * 7700;
        const dailySurplus = weeklySurplus / 7;
        dailyCalories = Math.round(tdee + dailySurplus);
        
        changeTarget = Math.round(dailySurplus);
        changeTargetLabel = 'Calorie Surplus Target:';
        dailyCaloriesLabel = 'Daily Calorie Intake for Weight Gain:';
        changeTargetItem.style.display = 'flex';
        
        infoText = `
            <p><strong>Weight Gain Plan:</strong> To gain <strong>${goalAmount} kg</strong> per week, you need a surplus of approximately <strong>${Math.round(weeklySurplus)}</strong> calories per week, which equals <strong>${Math.round(dailySurplus)}</strong> calories per day.</p>
            <p>Focus on nutrient-dense foods and combine with strength training to build muscle rather than just fat.</p>
            <p>Gradual weight gain (0.25-0.5 kg per week) is more sustainable and healthier than rapid weight gain.</p>
        `;
        infoBox.style.background = '#d4edda';
        infoBox.style.borderLeftColor = '#28a745';
    }
    
    // Calculate macros based on goal type
    let proteinPercent, carbsPercent, fatsPercent;
    
    if (goalType === 'loss') {
        // Weight Loss: Higher protein to preserve muscle, moderate carbs, lower fat
        proteinPercent = 0.35;  // 35%
        carbsPercent = 0.40;     // 40%
        fatsPercent = 0.25;      // 25%
    } else if (goalType === 'gain') {
        // Weight Gain: Moderate protein, higher carbs for energy, moderate fat
        proteinPercent = 0.25;   // 25%
        carbsPercent = 0.50;     // 50%
        fatsPercent = 0.25;      // 25%
    } else {
        // Maintenance: Balanced macros
        proteinPercent = 0.30;   // 30%
        carbsPercent = 0.45;     // 45%
        fatsPercent = 0.25;      // 25%
    }
    
    // Calculate macro calories
    const proteinCalories = dailyCalories * proteinPercent;
    const carbsCalories = dailyCalories * carbsPercent;
    const fatsCalories = dailyCalories * fatsPercent;
    
    // Convert to grams (Protein: 4 cal/g, Carbs: 4 cal/g, Fats: 9 cal/g)
    const proteinGrams = Math.round(proteinCalories / 4);
    let carbsGrams = Math.round(carbsCalories / 4);
    const fatsGrams = Math.round(fatsCalories / 9);
    
    // Recalculate actual calories (due to rounding)
    let actualProteinCal = proteinGrams * 4;
    let actualCarbsCal = carbsGrams * 4;
    let actualFatsCal = fatsGrams * 9;
    let totalMacroCalories = actualProteinCal + actualCarbsCal + actualFatsCal;
    
    // Adjust for rounding differences - add difference to carbs (most flexible macro)
    const calorieDifference = dailyCalories - totalMacroCalories;
    if (Math.abs(calorieDifference) > 0) {
        carbsGrams = carbsGrams + Math.round(calorieDifference / 4);
        actualCarbsCal = carbsGrams * 4;
        totalMacroCalories = actualProteinCal + actualCarbsCal + actualFatsCal;
    }
    
    // Display results
    document.getElementById('bmr').textContent = Math.round(bmr);
    document.getElementById('tdee').textContent = Math.round(tdee);
    if (goalType !== 'maintenance') {
        document.getElementById('changeTarget').textContent = changeTarget;
        document.getElementById('changeTargetLabel').textContent = changeTargetLabel;
    }
    document.getElementById('dailyCaloriesLabel').textContent = dailyCaloriesLabel;
    document.getElementById('dailyCalories').textContent = dailyCalories;
    document.getElementById('infoText').innerHTML = infoText;
    
    // Display macros
    document.getElementById('proteinGrams').textContent = proteinGrams;
    document.getElementById('proteinCalories').textContent = actualProteinCal + ' calories';
    document.getElementById('proteinPercent').textContent = (proteinPercent * 100).toFixed(0) + '%';
    
    document.getElementById('carbsGrams').textContent = carbsGrams;
    document.getElementById('carbsCalories').textContent = actualCarbsCal + ' calories';
    document.getElementById('carbsPercent').textContent = (carbsPercent * 100).toFixed(0) + '%';
    
    document.getElementById('fatsGrams').textContent = fatsGrams;
    document.getElementById('fatsCalories').textContent = actualFatsCal + ' calories';
    document.getElementById('fatsPercent').textContent = (fatsPercent * 100).toFixed(0) + '%';
    
    // Show results
    document.getElementById('results').classList.remove('hidden');
    
    // Scroll to results with mobile optimization
    const resultsElement = document.getElementById('results');
    if (window.matchMedia('(max-width: 768px)').matches) {
        // For mobile, scroll to top of results
        setTimeout(() => {
            resultsElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
    } else {
        resultsElement.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
});

