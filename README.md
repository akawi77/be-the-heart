# Be the heart

An interactive explanation of how CPR keeps blood reaching the brain, made for Hack Club Explorables.

Press and hold the chest to push, let go to let it rise. Readouts show your pace, how much pressure you have built up, and roughly how much blood reaches the brain. A pressure trace along the bottom draws each push like a hospital monitor. Lower down, a slider shows how survival changes with the minutes before someone starts CPR.

## Files
- `index.html`: the page and the chest drawing (SVG)
- `style.css`: layout, colours, light and dark mode
- `main.js`: the teaching model, the controls, the trace and the time slider

No libraries and no build step. Open `index.html` in a browser.

## The model
The numbers are a simplified teaching model, not a simulation. Each push moves the pressure part of the way toward how good that push was (best at 100 to 120 a minute). Stop for more than a second and it drains within a few seconds. Blood to the brain is shown as up to 30% of normal, the most good CPR manages.

## Sources
1. American Heart Association. 2025 Guidelines for CPR and ECC, Part 7: Adult Basic Life Support.
2. Ewy GA. Cardiocerebral resuscitation: the new cardiopulmonary resuscitation. Circulation 2005;111:2134-2142.
3. Schlesinger SA. Cardiopulmonary Resuscitation (CPR) in Adults. MSD Manual Professional Version, December 2024.
4. Schlesinger SA. Cardiac Arrest and CPR. MSD Manual Consumer Version, December 2024.
5. American Heart Association News, 11 November 2024: bystander CPR within 10 minutes of cardiac arrest (CARES registry).
