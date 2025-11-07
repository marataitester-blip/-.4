import React, { useState, useRef, useEffect, useCallback } from 'react';
import { TarotCard } from './types';
import { CARDS, CARD_BACK_URL, CLICK_SOUND_URL, BUTTON_HOVER_SOUND_URL, TTS_CLICK_SOUND_URL, SHUFFLE_SOUND_URL } from './constants';

const ShimmeringDust: React.FC = () => {
    const particles = Array.from({ length: 30 }); // Generate 30 dust particles

    return (
        <div className="absolute inset-0 w-full h-full overflow-hidden rounded-xl">
            {particles.map((_, i) => {
                const style = {
                    top: `${Math.random() * 100}%`,
                    left: `${Math.random() * 100}%`,
                    animationDelay: `${Math.random() * 4}s`,
                    '--tx-start': `${(Math.random() - 0.5) * 40}px`,
                    '--ty-start': `${(Math.random() - 0.5) * 40}px`,
                    '--tx-end': `${(Math.random() - 0.5) * 40}px`,
                    '--ty-end': `${(Math.random() - 0.5) * 40}px`,
                } as React.CSSProperties;

                return <div key={i} className="dust-particle" style={style} />;
            })}
        </div>
    );
};


const App: React.FC = () => {
    const [selectedCard, setSelectedCard] = useState<TarotCard | null>(null);
    const [isFlipped, setIsFlipped] = useState<boolean>(false);
    const [isDrawing, setIsDrawing] = useState<boolean>(false);
    const [showText, setShowText] = useState<boolean>(false);
    const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
    const [isShuffling, setIsShuffling] = useState<boolean>(false);

    const clickSoundRef = useRef<HTMLAudioElement>(null);
    const hoverSoundRef = useRef<HTMLAudioElement>(null);
    const ttsClickSoundRef = useRef<HTMLAudioElement>(null);
    const shuffleSoundRef = useRef<HTMLAudioElement>(null);

    useEffect(() => {
        // Preload voices for text-to-speech
        if (window.speechSynthesis && window.speechSynthesis.onvoiceschanged !== undefined) {
            window.speechSynthesis.onvoiceschanged = () => {
                window.speechSynthesis.getVoices();
            };
        }
    }, []);
    
    const playSound = (ref: React.RefObject<HTMLAudioElement>) => {
        if (ref.current) {
            ref.current.currentTime = 0;
            ref.current.play().catch(e => console.warn("Could not play sound:", e));
        }
    };

    const playHoverSound = useCallback(() => playSound(hoverSoundRef), []);

    const handleDrawCard = useCallback(() => {
        if (isDrawing) return;
        setIsDrawing(true);
        playSound(clickSoundRef);
        setShowText(false);

        const drawNewCard = () => {
            setIsShuffling(true);
            playSound(shuffleSoundRef);
            
            setTimeout(() => {
                setIsShuffling(false);
                
                const randomIndex = Math.floor(Math.random() * CARDS.length);
                const newCard = CARDS[randomIndex];
                setSelectedCard(newCard);

                setTimeout(() => {
                    setIsFlipped(true);
                    setTimeout(() => {
                        setShowText(true);
                        setIsDrawing(false);
                    }, 600);
                }, 50);

            }, 1500); // Shuffle animation duration
        };
        
        if (isFlipped) {
            setIsFlipped(false);
            setTimeout(drawNewCard, 800);
        } else {
            drawNewCard();
        }
    }, [isDrawing, isFlipped]);

    const handleSpeakText = useCallback(() => {
        playSound(ttsClickSoundRef);
        if (isSpeaking) {
            window.speechSynthesis.cancel();
            setIsSpeaking(false);
            return;
        }

        if (!selectedCard || !window.speechSynthesis) {
            return;
        }
        
        const textToSpeak = `Карта дня: ${selectedCard.name}. Ключевое слово: ${selectedCard.keyword}. ${selectedCard.description}`;
        const utterance = new SpeechSynthesisUtterance(textToSpeak);
        
        const voices = window.speechSynthesis.getVoices();
        const ruVoices = voices.filter(v => v.lang === 'ru-RU');

        let selectedVoice = ruVoices.find(v => v.name.includes('Yuri') || v.name.includes('Dmitry') || v.name.includes('Pavel'));
        if (!selectedVoice && ruVoices.length > 0) {
            selectedVoice = ruVoices[0];
        }
        
        if (selectedVoice) {
            utterance.voice = selectedVoice;
        }
        
        utterance.lang = 'ru-RU';
        utterance.rate = 0.8;
        utterance.pitch = 1.0;
        
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        window.speechSynthesis.speak(utterance);
    }, [selectedCard, isSpeaking]);

    return (
        <div className="bg-[#0f0f14] text-[#eae6df] min-h-screen w-full flex flex-col justify-center items-center p-5">
            <main className="max-w-md w-full text-center flex flex-col items-center">
                <h1 className="font-cinzel text-[#c7a87b] text-4xl md:text-5xl mb-6 tracking-wide">Карта дня</h1>

                <div className={`perspective w-full max-w-[320px] h-[550px] mb-4 ${isShuffling ? 'shuffling-card-container' : ''}`}>
                    <div
                        className={`preserve-3d relative w-full h-full transition-transform duration-1000 ease-[cubic-bezier(0.25,1,0.5,1)] ${isFlipped ? 'rotate-y-180' : ''}`}
                    >
                        {/* Card Front (Back of the physical card) */}
                        <div className={`backface-hidden absolute w-full h-full rounded-xl overflow-hidden bg-[#16161d] transition-all duration-500 ${!isFlipped ? 'border-2 border-[#c7a87b] shadow-[0_0_20px_2px_#c7a87b]' : 'border-transparent'}`}>
                             {!isFlipped && <ShimmeringDust />}
                            <img src={CARD_BACK_URL} alt="Рубашка" className="w-full h-full object-cover relative z-10" />
                        </div>

                        {/* Card Back (Face of the physical card) */}
                        <div className="backface-hidden absolute w-full h-full rounded-xl overflow-hidden bg-black rotate-y-180">
                            {selectedCard && (
                                <video
                                    key={selectedCard.video}
                                    src={selectedCard.video}
                                    autoPlay
                                    loop
                                    muted
                                    playsInline
                                    className="w-full h-full object-cover"
                                ></video>
                            )}
                        </div>
                    </div>
                </div>

                <div className={`w-full max-w-md transition-opacity duration-500 ${showText && isFlipped ? 'opacity-100' : 'opacity-0 h-0 overflow-hidden'}`}>
                    {selectedCard && (
                        <div className="bg-[#16161d] border border-[#c7a87b]/30 rounded-2xl shadow-2xl shadow-black/50 p-6 mb-6">
                            <h2 className="font-cinzel text-2xl font-semibold text-white mb-2">{selectedCard.name}</h2>
                            <p className="text-[#c9c3b8] italic mb-4">{selectedCard.keyword}</p>
                            <p className="text-left text-lg leading-relaxed whitespace-pre-line">{selectedCard.description}</p>
                            <button
                                onClick={handleSpeakText}
                                onMouseEnter={playHoverSound}
                                title="Озвучить текст"
                                className="mt-5 bg-transparent border border-[#c7a87b] text-[#c7a87b] rounded-full w-12 h-12 text-2xl cursor-pointer transition-all duration-200 hover:bg-[#c7a87b] hover:text-[#0f0f14]"
                            >
                                {isSpeaking ? '🔇' : '🔊'}
                            </button>
                        </div>
                    )}
                </div>

                <button
                    onClick={handleDrawCard}
                    onMouseEnter={playHoverSound}
                    disabled={isDrawing}
                    className="font-cinzel inline-block bg-[#c7a87b] text-[#0f0f14] border-none rounded-full text-lg font-bold py-4 px-10 cursor-pointer shadow-[0_2px_15px_rgba(199,168,123,0.3)] transition-all duration-200 hover:scale-105 hover:shadow-[0_4px_25px_rgba(199,168,123,0.5)] disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100"
                >
                    {isFlipped ? 'Вытянуть другую карту' : 'Вытянуть карту дня'}
                </button>
            </main>
            <audio ref={clickSoundRef} src={CLICK_SOUND_URL} preload="auto"></audio>
            <audio ref={hoverSoundRef} src={BUTTON_HOVER_SOUND_URL} preload="auto"></audio>
            <audio ref={ttsClickSoundRef} src={TTS_CLICK_SOUND_URL} preload="auto"></audio>
            <audio ref={shuffleSoundRef} src={SHUFFLE_SOUND_URL} preload="auto"></audio>
        </div>
    );
};

export default App;