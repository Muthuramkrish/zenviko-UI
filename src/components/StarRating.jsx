import React, { useState } from 'react';
import { Star, StarHalf } from 'lucide-react';

const StarRating = ({ rating, setRating, interactive = false, size = 5, showCount = false, count = 0 }) => {
    const [hover, setHover] = useState(0);

    // Determines which icon to show for a given position (1-5)
    // Returns: 'full', 'half', 'empty'
    const getStarState = (position, value) => {
        if (value >= position) return 'full';
        if (value >= position - 0.5) return 'half';
        return 'empty';
    };

    const effectiveRating = hover || rating;

    return (
        <div className="flex items-center gap-1">
            <div className="flex">
                {[1, 2, 3, 4, 5].map((star) => {
                    const state = getStarState(star, effectiveRating);

                    const commonClasses = `
                        ${interactive ? 'cursor-pointer transition-transform hover:scale-110' : ''}
                        ${state !== 'empty' ? 'text-yellow-400' : 'text-gray-200'}
                        ${state === 'full' ? 'fill-yellow-400' : ''}
                        ${state === 'empty' ? 'fill-gray-200' : ''}
                    `;
                    // Note: lucide StarHalf is the left half filled. 
                    // We stick to simple logic: if it's half, show StarHalf with fill-yellow-400

                    return (
                        <div
                            key={star}
                            className="relative"
                            style={{ width: `${size * 4}px`, height: `${size * 4}px` }}
                            onClick={() => interactive && setRating(star)}
                            onMouseEnter={() => interactive && setHover(star)}
                            onMouseLeave={() => interactive && setHover(0)}
                        >
                            {state === 'half' ? (
                                <StarHalf
                                    className={`${commonClasses} fill-yellow-400`}
                                    style={{ width: '100%', height: '100%' }}
                                />
                            ) : (
                                <Star
                                    className={`${commonClasses}`}
                                    style={{ width: '100%', height: '100%' }}
                                />
                            )}
                        </div>
                    );
                })}
            </div>
            {showCount && (
                <span className="text-sm text-gray-500 font-medium ml-2">
                    ({Number(rating).toFixed(1)}) • {count} Reviews
                </span>
            )}
        </div>
    );
};

export default StarRating;
