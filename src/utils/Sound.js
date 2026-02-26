export const playNotificationSound = (type = 'success') => {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;

        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.connect(gain);
        gain.connect(ctx.destination);

        const now = ctx.currentTime;

        if (type === 'success') {
            // Pleasant "Ding" (Sine wave, C6 -> E6 slide)
            osc.type = 'sine';
            osc.frequency.setValueAtTime(1046.5, now); // C6
            osc.frequency.exponentialRampToValueAtTime(1318.5, now + 0.1); // E6

            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.5);

            osc.start(now);
            osc.stop(now + 0.5);
        }
        else if (type === 'error') {
            // "Thud" / "Error" (Triangle wave, low pitch)
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(150, now);
            osc.frequency.linearRampToValueAtTime(100, now + 0.2);

            gain.gain.setValueAtTime(0.15, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.3);

            osc.start(now);
            osc.stop(now + 0.3);
        }
        else if (type === 'warning') {
            // Double "Beep"
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(440, now);

            // First beep
            gain.gain.setValueAtTime(0.05, now);
            gain.gain.linearRampToValueAtTime(0, now + 0.1);

            // Second beep
            const secondBeep = ctx.createOscillator();
            const secondGain = ctx.createGain();
            secondBeep.type = 'sawtooth';
            secondBeep.frequency.setValueAtTime(440, now + 0.15);
            secondBeep.connect(secondGain);
            secondGain.connect(ctx.destination);

            secondGain.gain.setValueAtTime(0.05, now + 0.15);
            secondGain.gain.linearRampToValueAtTime(0, now + 0.25);

            osc.start(now);
            osc.stop(now + 0.1);

            secondBeep.start(now + 0.15);
            secondBeep.stop(now + 0.25);
        }
        else {
            // Default / Info (Simple pop)
            osc.type = 'sine';
            osc.frequency.setValueAtTime(800, now);
            osc.frequency.exponentialRampToValueAtTime(600, now + 0.15);

            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);

            osc.start(now);
            osc.stop(now + 0.2);
        }

    } catch (error) {
        console.warn('Audio playback failed', error);
    }
};
