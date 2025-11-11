"use client";

import { useState, useEffect } from "react";
import { Star, User, Edit, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useSession } from "@/lib/auth-client";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Cloud9LoaderInline } from "@/components/ui/Cloud9Loader";
import Image from "next/image";

interface Review {
  id: number;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    image: string | null;
  };
}

interface ReviewSectionProps {
  menuItemId: number;
  menuItemName: string;
  isAdmin?: boolean;
}

export function ReviewSection({
  menuItemId,
  menuItemName,
  isAdmin = false,
}: ReviewSectionProps) {
  const { data: session } = useSession();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [statistics, setStatistics] = useState({
    averageRating: 0,
    totalReviews: 0,
  });
  const [loading, setLoading] = useState(true);
  const [canReview, setCanReview] = useState(false);
  const [eligibleOrders, setEligibleOrders] = useState<any[]>([]);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<number | null>(null);
  const [editRating, setEditRating] = useState(5);
  const [editComment, setEditComment] = useState("");

  useEffect(() => {
    fetchReviews();
    if (session?.user && !isAdmin) {
      checkCanReview();
    }
  }, [menuItemId, session, isAdmin]);

  const fetchReviews = async () => {
    try {
      const token = localStorage.getItem("bearer_token");
      const res = await fetch(`/api/menu/${menuItemId}/reviews`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (res.ok) {
        const data = await res.json();
        setReviews(data.reviews || []);
        setStatistics(data.statistics || { averageRating: 0, totalReviews: 0 });
      }
    } catch (error) {
      console.error("Failed to fetch reviews:", error);
    } finally {
      setLoading(false);
    }
  };

  const checkCanReview = async () => {
    try {
      const token = localStorage.getItem("bearer_token");
      const res = await fetch(`/api/user/can-review/${menuItemId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setCanReview(data.canReview);
        setEligibleOrders(data.eligibleOrders || []);
        
        // Auto-select first eligible order
        const firstEligible = data.eligibleOrders?.find(
          (o: any) => !o.alreadyReviewed
        );
        if (firstEligible) {
          setSelectedOrderId(firstEligible.orderId);
        }
      }
    } catch (error) {
      console.error("Failed to check review eligibility:", error);
    }
  };

  const handleSubmitReview = async () => {
    if (!selectedOrderId) {
      toast.error("Please select an order");
      return;
    }

    setSubmitting(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          menuItemId,
          orderId: selectedOrderId,
          rating,
          comment: comment.trim() || null,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success("Review submitted successfully!");
        setShowReviewForm(false);
        setRating(5);
        setComment("");
        fetchReviews();
        checkCanReview();
      } else {
        toast.error(data.error || "Failed to submit review");
      }
    } catch (error) {
      toast.error("Failed to submit review");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditReview = async (reviewId: number) => {
    setSubmitting(true);
    try {
      const token = localStorage.getItem("bearer_token");
      const res = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rating: editRating,
          comment: editComment.trim() || null,
        }),
      });

      if (res.ok) {
        toast.success("Review updated successfully");
        setEditingReviewId(null);
        fetchReviews();
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to update review");
      }
    } catch (error) {
      toast.error("Failed to update review");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteReview = async (reviewId: number) => {
    if (!confirm("Are you sure you want to delete this review?")) return;

    try {
      const token = localStorage.getItem("bearer_token");
      const res = await fetch(`/api/admin/reviews/${reviewId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        toast.success("Review deleted successfully");
        fetchReviews();
      } else {
        const data = await res.json();
        toast.error(data.error || "Failed to delete review");
      }
    } catch (error) {
      toast.error("Failed to delete review");
    }
  };

  const startEditing = (review: Review) => {
    setEditingReviewId(review.id);
    setEditRating(review.rating);
    setEditComment(review.comment || "");
  };

  const cancelEditing = () => {
    setEditingReviewId(null);
    setEditRating(5);
    setEditComment("");
  };

  const renderStars = (rating: number, interactive = false, onRate?: (r: number) => void) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`h-5 w-5 ${
              star <= rating
                ? "fill-orange-500 text-orange-500"
                : "text-gray-300"
            } ${interactive ? "cursor-pointer hover:scale-110 transition-transform" : ""}`}
            onClick={() => interactive && onRate?.(star)}
          />
        ))}
      </div>
    );
  };

  if (loading) {
    return <Cloud9LoaderInline message="Loading reviews..." />;
  }

  return (
    <div className="space-y-6">
      {/* Statistics Header */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-4xl font-bold">{statistics.averageRating.toFixed(1)}</span>
                {renderStars(Math.round(statistics.averageRating))}
              </div>
              <p className="text-muted-foreground">
                {statistics.totalReviews} {statistics.totalReviews === 1 ? "review" : "reviews"}
              </p>
            </div>

            {session?.user && canReview && !showReviewForm && !isAdmin && (
              <Button onClick={() => setShowReviewForm(true)} className="bg-orange-500 hover:bg-orange-600">
                Write a Review
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Review Form */}
      {showReviewForm && session?.user && !isAdmin && (
        <Card className="border-orange-200">
          <CardHeader>
            <CardTitle>Write Your Review for {menuItemName}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {eligibleOrders.length > 1 && (
              <div>
                <label className="block text-sm font-medium mb-2">
                  Select Order
                </label>
                <select
                  value={selectedOrderId || ""}
                  onChange={(e) => setSelectedOrderId(Number(e.target.value))}
                  className="w-full p-2 border rounded-md"
                  disabled={submitting}
                >
                  {eligibleOrders
                    .filter((o) => !o.alreadyReviewed)
                    .map((order) => (
                      <option key={order.orderId} value={order.orderId}>
                        Order #{order.orderId} - {new Date(order.orderDate).toLocaleDateString()}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-2">Rating</label>
              {renderStars(rating, true, setRating)}
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">
                Comment (optional)
              </label>
              <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience..."
                rows={4}
                disabled={submitting}
              />
            </div>

            <div className="flex gap-2">
              <Button
                onClick={handleSubmitReview}
                disabled={submitting || !selectedOrderId}
                className="bg-orange-500 hover:bg-orange-600"
              >
                {submitting ? "Submitting..." : "Submit Review"}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setShowReviewForm(false);
                  setComment("");
                  setRating(5);
                }}
                disabled={submitting}
              >
                Cancel
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Reviews List */}
      <div className="space-y-4">
        {reviews.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center text-muted-foreground">
              No reviews yet. Be the first to review!
            </CardContent>
          </Card>
        ) : (
          reviews.map((review) => (
            <Card key={review.id}>
              <CardContent className="pt-6">
                {editingReviewId === review.id ? (
                  // Edit Mode
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-3">
                      {review.user.image ? (
                        <Image
                          src={review.user.image}
                          alt={review.user.name}
                          width={40}
                          height={40}
                          className="rounded-full"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                          <User className="h-5 w-5 text-orange-500" />
                        </div>
                      )}
                      <div>
                        <p className="font-semibold">{review.user.name}</p>
                        <p className="text-sm text-muted-foreground">Editing review</p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2">Rating</label>
                      {renderStars(editRating, true, setEditRating)}
                    </div>

                    <div>
                      <label className="block text-sm font-medium mb-2">Comment</label>
                      <Textarea
                        value={editComment}
                        onChange={(e) => setEditComment(e.target.value)}
                        placeholder="Share your experience..."
                        rows={4}
                        disabled={submitting}
                      />
                    </div>

                    <div className="flex gap-2">
                      <Button
                        onClick={() => handleEditReview(review.id)}
                        disabled={submitting}
                        className="bg-orange-500 hover:bg-orange-600"
                      >
                        {submitting ? "Saving..." : "Save Changes"}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={cancelEditing}
                        disabled={submitting}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  // View Mode
                  <>
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        {review.user.image ? (
                          <Image
                            src={review.user.image}
                            alt={review.user.name}
                            width={40}
                            height={40}
                            className="rounded-full"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                            <User className="h-5 w-5 text-orange-500" />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold">{review.user.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(review.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>

                      {isAdmin && (
                        <div className="flex gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => startEditing(review)}
                            className="text-blue-500 hover:text-blue-700 hover:bg-blue-50"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteReview(review.id)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>

                    {renderStars(review.rating)}

                    {review.comment && (
                      <p className="mt-3 text-muted-foreground">{review.comment}</p>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}