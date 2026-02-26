
import React, { useState, useRef, useEffect } from 'react';

const ProductImageMagnifier = ({
    src,
    alt,
    className = "",
    width = "100%",
    height = "100%",
    zoomLevel = 2.5
}) => {
    const [showZoom, setShowZoom] = useState(false);
    const [lensPosition, setLensPosition] = useState({ x: 0, y: 0 });
    const [backgroundPosition, setBackgroundPosition] = useState({ x: 0, y: 0 });
    const [isMobile, setIsMobile] = useState(false);
    const containerRef = useRef(null);
    const imgRef = useRef(null);

    // Zoom window dimensions
    const zoomWindowSize = 600; // Large premium view
    const lensSize = zoomWindowSize / zoomLevel;

    useEffect(() => {
        const checkMobile = () => {
            setIsMobile(window.innerWidth < 1024); // Disable on mobile/tablet (lg breakpoint)
        };
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const handleMouseMove = (e) => {
        if (!containerRef.current || isMobile) return;

        const { left, top, width, height } = containerRef.current.getBoundingClientRect();

        // Calculate mouse position relative to the image container
        let x = e.clientX - left;
        let y = e.clientY - top;

        // Calculate lens position (centered on mouse)
        let lensX = x - lensSize / 2;
        let lensY = y - lensSize / 2;

        // Clamp lens within the image bounds
        if (lensX < 0) lensX = 0;
        if (lensY < 0) lensY = 0;
        if (lensX > width - lensSize) lensX = width - lensSize;
        if (lensY > height - lensSize) lensY = height - lensSize;

        setLensPosition({ x: lensX, y: lensY });

        // Calculate background position for the zoom window
        // We want the zoom window to show exactly what's under the lens
        // Ratio of lens position to image dimensions
        const bgX = (lensX / width) * 100;
        const bgY = (lensY / height) * 100;

        // Adjust calculations to map correctly:
        // When lens is at 0, bgPos should be 0%
        // When lens is at max (width - lensSize), bgPos should be 100%
        // This creates a perfect mapping
        const xPercent = (lensX / (width - lensSize)) * 100;
        const yPercent = (lensY / (height - lensSize)) * 100;

        setBackgroundPosition({ x: xPercent, y: yPercent });
    };

    const handleMouseEnter = () => {
        if (!isMobile) setShowZoom(true);
    };

    const handleMouseLeave = () => {
        setShowZoom(false);
    };

    return (
        <div className="relative w-full h-full z-20 group">
            {/* Image Container - This has the overflow hidden and border radius */}
            <div
                ref={containerRef}
                className="relative w-full h-full overflow-hidden rounded-2xl bg-white cursor-crosshair"
                onMouseEnter={handleMouseEnter}
                onMouseLeave={handleMouseLeave}
                onMouseMove={handleMouseMove}
            >
                <img
                    ref={imgRef}
                    src={src}
                    alt={alt}
                    className={`w-full h-full object-contain p-4 transition-opacity duration-300 ${className}`}
                />

                {/* Lens Overlay */}
                {showZoom && !isMobile && (
                    <div
                        className="absolute border border-primary-400/50 bg-primary-100/20 backdrop-blur-[1px] cursor-crosshair pointer-events-none"
                        style={{
                            left: `${lensPosition.x}px`,
                            top: `${lensPosition.y}px`,
                            width: `${lensSize}px`,
                            height: `${lensSize}px`,
                            boxShadow: '0 0 0 1000px rgba(255, 255, 255, 0.4)' // Dim surrounding area
                        }}
                    >
                        {/* Optional: Grid pattern inside lens for "tech" feel */}
                        <div className="absolute inset-0 opacity-20"
                            style={{ backgroundImage: 'radial-gradient(circle, #3b82f6 1px, transparent 1px)', backgroundSize: '10px 10px' }}>
                        </div>
                    </div>
                )}
            </div>

            {/* Zoom Window - Floats outside the container */}
            {showZoom && !isMobile && (
                <div
                    className="absolute z-50 overflow-hidden rounded-2xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.25)] border border-gray-100 bg-white animate-fade-in"
                    style={{
                        left: 'calc(100% + 20px)', // Gap of 20px
                        top: 0,
                        width: `${zoomWindowSize}px`,
                        height: `${zoomWindowSize}px`, // Square zoom window
                        backgroundImage: `url(${src})`,
                        backgroundPosition: `${backgroundPosition.x}% ${backgroundPosition.y}%`,
                        backgroundSize: `${zoomLevel * 100}%`,
                        backgroundRepeat: 'no-repeat',
                    }}
                >
                    {/* Zoom Label */}
                    <div className="absolute bottom-4 right-4 bg-black/50 backdrop-blur-md text-white text-xs font-bold px-3 py-1.5 rounded-full">
                        {zoomLevel}x Zoom
                    </div>
                </div>
            )}
        </div>
    );
};

export default ProductImageMagnifier;
