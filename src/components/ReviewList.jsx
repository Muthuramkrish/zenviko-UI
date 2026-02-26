import React, { useState, useEffect } from 'react';
import StarRating from './StarRating';
import { User, ChevronDown, ChevronUp } from 'lucide-react';
import * as reviewApi from '../api/reviewApi';

const ReviewList = ({ productId, refreshTrigger }) => {
    const [reviews, setReviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [isExpanded, setIsExpanded] = useState(false);
    const [total, setTotal] = useState(0);

    useEffect(() => {
        const fetchReviews = async () => {
            if (!productId) return;
            setLoading(true);
            try {
                const res = await reviewApi.getReviews(productId);
                if (res.success) {
                    setReviews(res.data);
                    setTotal(res.total);
                }
            } catch (error) {
                console.error("Failed to load reviews", error);
            } finally {
                setLoading(false);
            }
        };
        fetchReviews();
    }, [productId, refreshTrigger]);

    if (loading) return <div className="py-8 text-center text-gray-500">Loading reviews...</div>;

    if (reviews.length === 0) {
        return (
            <div className="py-8 text-center bg-gray-50 rounded-2xl border border-gray-100">
                <p className="text-gray-500">No reviews yet. Be the first to share your thoughts!</p>
            </div>
        );
    }

    const displayedReviews = isExpanded ? reviews : reviews.slice(0, 3);

    return (
        <div className="space-y-6">
            <div className="space-y-4">
                {displayedReviews.map((review) => (
                    <div key={review._id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                        <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-bold text-lg">
                                    {review.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <h4 className="font-bold text-gray-900">{review.name}</h4>
                                    <span className="text-xs text-gray-400">
                                        {new Date(review.createdAt).toLocaleDateString("en-US", { year: 'numeric', month: 'short', day: 'numeric' })}
                                    </span>
                                </div>
                            </div>
                            <StarRating rating={review.rating} size={4} />
                        </div>
                        <p className="text-gray-600 leading-relaxed text-sm sm:text-base">
                            {review.comment}
                        </p>
                        {review.reply && (
                            <div className="mt-4 bg-gray-50 p-4 rounded-xl border border-gray-200">
                                <div className="flex items-center gap-2 mb-1">
                                    <div className="w-1.5 h-1.5 rounded-full bg-primary-600"></div>
                                    <span className="text-xs font-bold text-gray-900">Response from Admin</span>
                                    <span className="text-[10px] text-gray-400">• {new Date(review.reply.createdAt).toLocaleDateString()}</span>
                                </div>
                                <p className="text-sm text-gray-600 leading-relaxed pl-3.5 border-l-2 border-gray-200">
                                    {review.reply.text}
                                </p>
                            </div>
                        )}
                    </div>
                ))}
            </div>

            {reviews.length > 3 && (
                <div className="text-center">
                    <button
                        onClick={() => setIsExpanded(!isExpanded)}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 hover:border-gray-300 transition-all shadow-sm group"
                    >
                        {isExpanded ? (
                            <>Show Less <ChevronUp className="w-4 h-4 group-hover:-translate-y-0.5 transition-transform" /></>
                        ) : (
                            <>Show All {total} Reviews <ChevronDown className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" /></>
                        )}
                    </button>
                </div>
            )}
        </div>
    );
};

export default ReviewList;
