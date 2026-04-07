document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const distanceInput = document.getElementById('distance');
    const roundTripToggle = document.getElementById('round-trip');
    
    const carSelect = document.getElementById('car-select');
    const customMileageGroup = document.getElementById('custom-mileage-group');
    const mileageInput = document.getElementById('mileage');

    const fuelPricePreset = document.getElementById('fuel-price-preset');
    const customPriceGroup = document.getElementById('custom-price-group');
    const fuelPriceInput = document.getElementById('fuel-price');

    const splitPersonsInput = document.getElementById('split-persons');
    const splitResultBox = document.getElementById('split-result-box');

    // Result Elements
    const resDistance = document.getElementById('res-distance');
    const resMileage = document.getElementById('res-mileage');
    const resFuel = document.getElementById('res-fuel');
    const resTotalCost = document.getElementById('res-total-cost');
    const resSplitCost = document.getElementById('res-split-cost');

    // Routing Elements
    const fromLocationInput = document.getElementById('from-location');
    const toLocationInput = document.getElementById('to-location');
    const calcDistanceBtn = document.getElementById('calc-distance-btn');
    const routeStatus = document.getElementById('route-status');

    // Initialization
    function toggleCustomFields() {
        if (carSelect.value === 'custom') {
            customMileageGroup.style.display = 'block';
        } else {
            customMileageGroup.style.display = 'none';
            mileageInput.value = carSelect.value;
        }

        if (fuelPricePreset.value === 'custom') {
            customPriceGroup.style.display = 'block';
        } else {
            customPriceGroup.style.display = 'none';
            fuelPriceInput.value = fuelPricePreset.value;
        }
        
        calculate();
    }

    // Event Listeners for Input changes
    const inputs = [distanceInput, roundTripToggle, carSelect, mileageInput, fuelPricePreset, fuelPriceInput, splitPersonsInput];
    inputs.forEach(input => {
        input.addEventListener('input', () => {
            if (input === carSelect || input === fuelPricePreset) toggleCustomFields();
            calculate();
        });
    });

    // Calculate Core Function
    function calculate() {
        let distance = parseFloat(distanceInput.value) || 0;
        let mileage = parseFloat(mileageInput.value) || 0;
        let fuelPrice = parseFloat(fuelPriceInput.value) || 0;
        let persons = parseInt(splitPersonsInput.value) || 1;

        if (roundTripToggle.checked) {
            distance *= 2;
        }

        if (distance > 0 && mileage > 0 && fuelPrice > 0) {
            const fuelNeeded = distance / mileage;
            const totalCost = fuelNeeded * fuelPrice;

            resDistance.textContent = `${distance.toFixed(1)} km`;
            resMileage.textContent = `${mileage} km/l`;
            resFuel.textContent = `${fuelNeeded.toFixed(2)} L`;
            resTotalCost.textContent = `₹${Math.round(totalCost)}`;

            if (persons > 1) {
                splitResultBox.style.display = 'block';
                const splitCost = totalCost / persons;
                resSplitCost.textContent = `₹${Math.round(splitCost)}`;
            } else {
                splitResultBox.style.display = 'none';
            }
        } else {
            resDistance.textContent = `0 km`;
            resMileage.textContent = `0 km/l`;
            resFuel.textContent = `0 L`;
            resTotalCost.textContent = `₹0`;
            splitResultBox.style.display = 'none';
        }
    }

    // Geocoding & Routing API functionality
    async function getCoordinates(city) {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(city)}`);
        const data = await response.json();
        if (data && data.length > 0) {
            return { lat: parseFloat(data[0].lat), lon: parseFloat(data[0].lon) };
        }
        throw new Error(`Location not found: ${city}`);
    }

    async function getRouteDistance(coords1, coords2) {
        const response = await fetch(`https://router.project-osrm.org/route/v1/driving/${coords1.lon},${coords1.lat};${coords2.lon},${coords2.lat}?overview=false`);
        const data = await response.json();
        if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
            return data.routes[0].distance / 1000; // Convert meters to km
        }
        throw new Error('Could not calculate route distance.');
    }

    calcDistanceBtn.addEventListener('click', async () => {
        const fromLoc = fromLocationInput.value.trim();
        const toLoc = toLocationInput.value.trim();

        if (!fromLoc || !toLoc) {
            routeStatus.textContent = 'Please enter both locations.';
            routeStatus.className = 'status-text error';
            return;
        }

        calcDistanceBtn.disabled = true;
        calcDistanceBtn.textContent = 'Calculating...';
        routeStatus.textContent = '';
        routeStatus.className = 'status-text';

        try {
            const coordsFrom = await getCoordinates(fromLoc);
            const coordsTo = await getCoordinates(toLoc);
            const apiDistance = await getRouteDistance(coordsFrom, coordsTo);
            
            distanceInput.value = apiDistance.toFixed(1);
            routeStatus.textContent = `Route found. Distance set to ${apiDistance.toFixed(1)} km.`;
            routeStatus.style.color = '#00e676';
            
            calculate();
        } catch (error) {
            console.error(error);
            routeStatus.textContent = 'Error: ' + error.message;
            routeStatus.className = 'status-text error';
        } finally {
            calcDistanceBtn.disabled = false;
            calcDistanceBtn.textContent = 'Get Distance';
        }
    });

    // Run custom field check on startup
    toggleCustomFields();
});

// PWA Service Worker Registration
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then(reg => console.log('Service Worker registered', reg))
            .catch(err => console.error('Service Worker registration failed', err));
    });
}
