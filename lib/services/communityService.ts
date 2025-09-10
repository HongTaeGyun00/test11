import { supabase } from "../supabase";
import {
  CommunityPost,
  Comment,
  Cat,
  EmotionRecord,
  CommunityFilters,
} from "../types/community";

// 게시글 관련 서비스
export const postService = {
  // 모든 게시글 가져오기 (페이지네이션 포함)
  async getAllPosts(
    pageSize: number = 20,
    offset: number = 0
  ): Promise<{
    posts: CommunityPost[];
    hasMore: boolean;
    total: number;
  }> {
    try {
      // 전체 개수 가져오기
      const { count } = await supabase
        .from("posts")
        .select("*", { count: "exact", head: true });

      // 게시글 데이터 가져오기
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .order("created_at", { ascending: false })
        .range(offset, offset + pageSize - 1);

      if (error) throw error;

      const posts =
        (data?.map((post) => ({
          ...post,
          id: post.id,
          type: post.type,
          authorId: post.author_id,
          authorName: post.author_name,
          authorAvatar: post.author_avatar,
          movieTitle: post.movie_title,
          emotionEmoji: post.emotion_emoji,
          emotionIntensity: post.emotion_intensity,
          likedBy: post.liked_by || [],
          isActive: post.is_active,
          createdAt: new Date(post.created_at),
          updatedAt: new Date(post.updated_at),
        })) as CommunityPost[]) || [];

      return {
        posts,
        hasMore: offset + pageSize < (count || 0),
        total: count || 0,
      };
    } catch (error) {
      console.error("Error fetching posts:", error);
      throw new Error("게시글을 불러오는데 실패했습니다.");
    }
  },

  // 필터링된 게시글 가져오기
  async getFilteredPosts(
    filters: CommunityFilters,
    pageSize: number = 20,
    offset: number = 0
  ): Promise<{
    posts: CommunityPost[];
    hasMore: boolean;
    total: number;
  }> {
    try {
      let query = supabase.from("posts").select("*", { count: "exact" });

      // 필터 적용
      if (filters.type) {
        query = query.eq("type", filters.type);
      }

      if (filters.status) {
        query = query.eq("status", filters.status);
      }

      if (filters.authorId) {
        query = query.eq("author_id", filters.authorId);
      }

      if (filters.tags && filters.tags.length > 0) {
        query = query.overlaps("tags", filters.tags);
      }

      // 정렬
      const sortBy = filters.sortBy || "created_at";
      const sortOrder =
        filters.sortOrder === "asc"
          ? { ascending: true }
          : { ascending: false };

      // Supabase 컬럼명으로 변환
      const sortColumn = sortBy === "createdAt" ? "created_at" : sortBy;
      query = query.order(sortColumn, sortOrder);

      // 페이지네이션
      const { data, error, count } = await query.range(
        offset,
        offset + pageSize - 1
      );

      if (error) throw error;

      const posts =
        (data?.map((post) => ({
          ...post,
          id: post.id,
          type: post.type,
          authorId: post.author_id,
          authorName: post.author_name,
          authorAvatar: post.author_avatar,
          movieTitle: post.movie_title,
          emotionEmoji: post.emotion_emoji,
          emotionIntensity: post.emotion_intensity,
          likedBy: post.liked_by || [],
          isActive: post.is_active,
          createdAt: new Date(post.created_at),
          updatedAt: new Date(post.updated_at),
        })) as CommunityPost[]) || [];

      return {
        posts,
        hasMore: offset + pageSize < (count || 0),
        total: count || 0,
      };
    } catch (error) {
      console.error("Error filtering posts:", error);
      throw new Error("게시글 검색에 실패했습니다.");
    }
  },

  // 게시글 ID로 가져오기
  async getPostById(id: string): Promise<CommunityPost | null> {
    try {
      const { data, error } = await supabase
        .from("posts")
        .select("*")
        .eq("id", id)
        .single();

      if (error) {
        if (error.code === "PGRST116") return null; // No rows found
        throw error;
      }

      return {
        ...data,
        id: data.id,
        type: data.type,
        authorId: data.author_id,
        authorName: data.author_name,
        authorAvatar: data.author_avatar,
        movieTitle: data.movie_title,
        emotionEmoji: data.emotion_emoji,
        emotionIntensity: data.emotion_intensity,
        likedBy: data.liked_by || [],
        isActive: data.is_active,
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at),
      } as CommunityPost;
    } catch (error) {
      console.error("Error fetching post by ID:", error);
      throw new Error("게시글을 불러오는데 실패했습니다.");
    }
  },

  // 게시글 추가
  async addPost(
    post: Omit<CommunityPost, "id" | "createdAt" | "updatedAt">
  ): Promise<string> {
    try {
      // 게시글 데이터를 Supabase 스키마에 맞게 변환
      const postData = {
        type: post.type,
        author_id: post.authorId,
        author_name: post.authorName,
        author_avatar: post.authorAvatar,
        title: post.title,
        content: post.content,
        movie_title: post.movieTitle,
        rating: post.rating,
        emotion: post.emotion,
        emotion_emoji: post.emotionEmoji,
        emotion_intensity: post.emotionIntensity,
        tags: post.tags,
        likes: post.likes,
        liked_by: post.likedBy || [],
        comments: post.comments,
        views: post.views,
        is_active: post.isActive,
        status: post.status,
      };

      const { data, error } = await supabase
        .from("posts")
        .insert([postData])
        .select()
        .single();

      if (error) throw error;

      // 사용자 통계 업데이트
      await userStatsService.incrementPostCount(post.authorId, post.type);

      return data.id;
    } catch (error) {
      console.error("Error adding post:", error);
      throw new Error("게시글 작성에 실패했습니다.");
    }
  },

  // 게시글 업데이트
  async updatePost(id: string, updates: Partial<CommunityPost>): Promise<void> {
    try {
      // Supabase 스키마에 맞게 필드명 변환
      const updateData: any = {};

      if (updates.title !== undefined) updateData.title = updates.title;
      if (updates.content !== undefined) updateData.content = updates.content;
      if (updates.movieTitle !== undefined)
        updateData.movie_title = updates.movieTitle;
      if (updates.rating !== undefined) updateData.rating = updates.rating;
      if (updates.emotion !== undefined) updateData.emotion = updates.emotion;
      if (updates.emotionEmoji !== undefined)
        updateData.emotion_emoji = updates.emotionEmoji;
      if (updates.emotionIntensity !== undefined)
        updateData.emotion_intensity = updates.emotionIntensity;
      if (updates.tags !== undefined) updateData.tags = updates.tags;
      if (updates.isActive !== undefined)
        updateData.is_active = updates.isActive;
      if (updates.status !== undefined) updateData.status = updates.status;

      updateData.updated_at = new Date().toISOString();

      const { error } = await supabase
        .from("posts")
        .update(updateData)
        .eq("id", id);

      if (error) throw error;
    } catch (error) {
      console.error("Error updating post:", error);
      throw new Error("게시글 수정에 실패했습니다.");
    }
  },

  // 게시글 삭제
  async deletePost(id: string): Promise<void> {
    try {
      // 관련 댓글들도 함께 삭제 (CASCADE 설정이 되어있다면 자동으로 삭제됨)
      const { error } = await supabase.from("posts").delete().eq("id", id);

      if (error) throw error;
    } catch (error) {
      console.error("Error deleting post:", error);
      throw new Error("게시글 삭제에 실패했습니다.");
    }
  },

  // 좋아요 토글
  async toggleLike(postId: string, userId: string): Promise<void> {
    try {
      // 현재 게시글 정보 가져오기
      const { data: currentPost, error: fetchError } = await supabase
        .from("posts")
        .select("likes, liked_by, author_id")
        .eq("id", postId)
        .single();

      if (fetchError) throw fetchError;

      const likedBy = currentPost.liked_by || [];
      const isCurrentlyLiked = likedBy.includes(userId);

      let newLikedBy: string[];
      let newLikes: number;

      if (isCurrentlyLiked) {
        // 좋아요 취소
        newLikedBy = likedBy.filter((id: string) => id !== userId);
        newLikes = Math.max(0, currentPost.likes - 1);
      } else {
        // 좋아요 추가
        newLikedBy = [...likedBy, userId];
        newLikes = currentPost.likes + 1;
      }

      // 게시글 좋아요 상태 업데이트
      const { error: updateError } = await supabase
        .from("posts")
        .update({
          likes: newLikes,
          liked_by: newLikedBy,
          updated_at: new Date().toISOString(),
        })
        .eq("id", postId);

      if (updateError) throw updateError;

      // 게시글 작성자의 받은 좋아요 수 업데이트 (본인 제외)
      if (currentPost.author_id !== userId) {
        const incrementValue = isCurrentlyLiked ? -1 : 1;
        await userStatsService.incrementLikesReceived(
          currentPost.author_id,
          incrementValue
        );
      }
    } catch (error) {
      console.error("Error toggling like:", error);
      throw new Error("좋아요 처리에 실패했습니다.");
    }
  },

  // 조회수 증가
  async incrementViews(postId: string): Promise<void> {
    try {
      const { error } = await supabase.rpc("increment_post_views", {
        post_id: postId,
      });

      if (error) throw error;
    } catch (error) {
      console.error("Error incrementing views:", error);
      // 조회수 증가 실패는 조용히 처리
    }
  },

  // 실시간 게시글 구독
  subscribeToPost(
    postId: string,
    callback: (post: CommunityPost | null) => void
  ) {
    const channel = supabase
      .channel(`post:${postId}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "posts",
          filter: `id=eq.${postId}`,
        },
        (payload) => {
          if (payload.eventType === "DELETE") {
            callback(null);
          } else {
            const post = payload.new as any;
            callback({
              ...post,
              id: post.id,
              type: post.type,
              authorId: post.author_id,
              authorName: post.author_name,
              authorAvatar: post.author_avatar,
              movieTitle: post.movie_title,
              emotionEmoji: post.emotion_emoji,
              emotionIntensity: post.emotion_intensity,
              likedBy: post.liked_by || [],
              isActive: post.is_active,
              createdAt: new Date(post.created_at),
              updatedAt: new Date(post.updated_at),
            } as CommunityPost);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  },
};

export const userStatsService = {
  // 게시글 작성 시 통계 업데이트
  async incrementPostCount(
    userId: string,
    postType: "review" | "discussion" | "emotion"
  ): Promise<void> {
    try {
      const { error } = await supabase.rpc("increment_user_post_stats", {
        user_id: userId,
        post_type: postType,
      });

      if (error) throw error;
    } catch (error) {
      console.error("Error incrementing post count:", error);
    }
  },

  // 좋아요 받았을 때 통계 업데이트
  async incrementLikesReceived(
    userId: string,
    incrementValue: number = 1
  ): Promise<void> {
    try {
      const { error } = await supabase.rpc("increment_user_likes_received", {
        user_id: userId,
        increment_value: incrementValue,
      });

      if (error) throw error;
    } catch (error) {
      console.error("Error incrementing likes received:", error);
    }
  },

  // 댓글 받았을 때 통계 업데이트
  async incrementCommentsReceived(userId: string): Promise<void> {
    try {
      const { error } = await supabase.rpc("increment_user_comments_received", {
        user_id: userId,
      });

      if (error) throw error;
    } catch (error) {
      console.error("Error incrementing comments received:", error);
    }
  },
};

// 댓글 관련 서비스
export const commentService = {
  // 게시글의 댓글 가져오기
  async getCommentsByPostId(postId: string): Promise<Comment[]> {
    try {
      const { data, error } = await supabase
        .from("comments")
        .select("*")
        .eq("post_id", postId)
        .order("created_at", { ascending: true });

      if (error) throw error;

      const comments =
        (data?.map((comment) => ({
          ...comment,
          id: comment.id,
          postId: comment.post_id,
          authorId: comment.author_id,
          authorName: comment.author_name,
          authorAvatar: comment.author_avatar,
          parentCommentId: comment.parent_comment_id,
          likedBy: comment.liked_by || [],
          createdAt: new Date(comment.created_at),
          updatedAt: new Date(comment.updated_at),
        })) as Comment[]) || [];

      // 댓글을 계층구조로 변환
      const commentMap = new Map<string, Comment>();
      const rootComments: Comment[] = [];

      comments.forEach((comment) => {
        comment.replies = [];
        commentMap.set(comment.id, comment);

        if (comment.parentCommentId) {
          const parent = commentMap.get(comment.parentCommentId);
          if (parent) {
            parent.replies!.push(comment);
          }
        } else {
          rootComments.push(comment);
        }
      });

      return rootComments;
    } catch (error) {
      console.error("Error fetching comments:", error);
      throw new Error("댓글을 불러오는데 실패했습니다.");
    }
  },

  // 댓글 추가
  async addComment(
    comment: Omit<Comment, "id" | "createdAt" | "updatedAt">
  ): Promise<string> {
    try {
      const commentData = {
        post_id: comment.postId,
        author_id: comment.authorId,
        author_name: comment.authorName,
        author_avatar: comment.authorAvatar,
        content: comment.content,
        parent_comment_id: comment.parentCommentId,
        likes: comment.likes,
        liked_by: comment.likedBy || [],
      };

      const { data, error } = await supabase
        .from("comments")
        .insert([commentData])
        .select()
        .single();

      if (error) throw error;

      // 게시글의 댓글 수 증가
      const { error: updateError } = await supabase.rpc(
        "increment_post_comments",
        { post_id: comment.postId }
      );

      if (updateError) throw updateError;

      // 게시글 작성자 정보 가져와서 받은 댓글 수 증가
      const { data: postData, error: postError } = await supabase
        .from("posts")
        .select("author_id")
        .eq("id", comment.postId)
        .single();

      if (!postError && postData && postData.author_id !== comment.authorId) {
        await userStatsService.incrementCommentsReceived(postData.author_id);
      }

      return data.id;
    } catch (error) {
      console.error("Error adding comment:", error);
      throw new Error("댓글 작성에 실패했습니다.");
    }
  },

  // 댓글 업데이트
  async updateComment(id: string, updates: Partial<Comment>): Promise<void> {
    try {
      const updateData: any = {};

      if (updates.content !== undefined) updateData.content = updates.content;
      updateData.updated_at = new Date().toISOString();

      const { error } = await supabase
        .from("comments")
        .update(updateData)
        .eq("id", id);

      if (error) throw error;
    } catch (error) {
      console.error("Error updating comment:", error);
      throw new Error("댓글 수정에 실패했습니다.");
    }
  },

  // 댓글 삭제
  async deleteComment(id: string, postId: string): Promise<void> {
    try {
      const { error } = await supabase.from("comments").delete().eq("id", id);

      if (error) throw error;

      // 게시글의 댓글 수 감소
      const { error: updateError } = await supabase.rpc(
        "decrement_post_comments",
        { post_id: postId }
      );

      if (updateError) throw updateError;
    } catch (error) {
      console.error("Error deleting comment:", error);
      throw new Error("댓글 삭제에 실패했습니다.");
    }
  },

  // 댓글 좋아요 토글
  async toggleCommentLike(commentId: string, userId: string): Promise<void> {
    try {
      const { data: currentComment, error: fetchError } = await supabase
        .from("comments")
        .select("likes, liked_by")
        .eq("id", commentId)
        .single();

      if (fetchError) throw fetchError;

      const likedBy = currentComment.liked_by || [];
      const isCurrentlyLiked = likedBy.includes(userId);

      let newLikedBy: string[];
      let newLikes: number;

      if (isCurrentlyLiked) {
        newLikedBy = likedBy.filter((id: string) => id !== userId);
        newLikes = Math.max(0, currentComment.likes - 1);
      } else {
        newLikedBy = [...likedBy, userId];
        newLikes = currentComment.likes + 1;
      }

      const { error: updateError } = await supabase
        .from("comments")
        .update({
          likes: newLikes,
          liked_by: newLikedBy,
          updated_at: new Date().toISOString(),
        })
        .eq("id", commentId);

      if (updateError) throw updateError;
    } catch (error) {
      console.error("Error toggling comment like:", error);
      throw new Error("댓글 좋아요 처리에 실패했습니다.");
    }
  },
};

// 고양이 관련 서비스
export const catService = {
  // 사용자의 고양이들 가져오기
  async getCatsByUserId(userId: string): Promise<Cat[]> {
    try {
      const { data, error } = await supabase
        .from("cats")
        .select("*")
        .eq("user_id", userId);

      if (error) throw error;

      return (
        (data?.map((cat) => ({
          ...cat,
          id: cat.id,
          userId: cat.user_id,
          maxExperience: cat.max_experience,
          createdAt: new Date(cat.created_at),
          updatedAt: new Date(cat.updated_at),
        })) as Cat[]) || []
      );
    } catch (error) {
      console.error("Error fetching cats:", error);
      throw new Error("고양이 정보를 불러오는데 실패했습니다.");
    }
  },

  // 고양이 추가
  async addCat(
    cat: Omit<Cat, "id" | "createdAt" | "updatedAt">
  ): Promise<string> {
    try {
      const catData = {
        user_id: cat.userId,
        name: cat.name,
        emoji: cat.emoji,
        level: cat.level,
        type: cat.type,
        experience: cat.experience,
        max_experience: cat.maxExperience,
        description: cat.description,
        specialty: cat.specialty,
        achievements: cat.achievements,
        stats: cat.stats,
      };

      const { data, error } = await supabase
        .from("cats")
        .insert([catData])
        .select()
        .single();

      if (error) throw error;

      return data.id;
    } catch (error) {
      console.error("Error adding cat:", error);
      throw new Error("고양이 추가에 실패했습니다.");
    }
  },

  // 고양이 업데이트 (경험치, 레벨, 스탯 등)
  async updateCat(id: string, updates: Partial<Cat>): Promise<void> {
    try {
      const updateData: any = {};

      if (updates.name !== undefined) updateData.name = updates.name;
      if (updates.emoji !== undefined) updateData.emoji = updates.emoji;
      if (updates.level !== undefined) updateData.level = updates.level;
      if (updates.type !== undefined) updateData.type = updates.type;
      if (updates.experience !== undefined)
        updateData.experience = updates.experience;
      if (updates.maxExperience !== undefined)
        updateData.max_experience = updates.maxExperience;
      if (updates.description !== undefined)
        updateData.description = updates.description;
      if (updates.specialty !== undefined)
        updateData.specialty = updates.specialty;
      if (updates.achievements !== undefined)
        updateData.achievements = updates.achievements;
      if (updates.stats !== undefined) updateData.stats = updates.stats;

      updateData.updated_at = new Date().toISOString();

      const { error } = await supabase
        .from("cats")
        .update(updateData)
        .eq("id", id);

      if (error) throw error;
    } catch (error) {
      console.error("Error updating cat:", error);
      throw new Error("고양이 정보 수정에 실패했습니다.");
    }
  },

  // 활동에 따른 고양이 경험치 증가
  async addExperience(
    userId: string,
    activityType: "review" | "discussion" | "emotion",
    points: number
  ): Promise<void> {
    try {
      const { error } = await supabase.rpc("add_cat_experience", {
        user_id: userId,
        activity_type: activityType,
        points: points,
      });

      if (error) throw error;
    } catch (error) {
      console.error("Error adding cat experience:", error);
    }
  },
};

// 감정 기록 관련 서비스
export const emotionService = {
  // 사용자의 감정 기록 가져오기
  async getEmotionsByUserId(userId: string): Promise<EmotionRecord[]> {
    try {
      const { data, error } = await supabase
        .from("emotions")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      return (
        (data?.map((emotion) => ({
          ...emotion,
          id: emotion.id,
          userId: emotion.user_id,
          movieTitle: emotion.movie_title,
          createdAt: new Date(emotion.created_at),
          updatedAt: new Date(emotion.updated_at),
        })) as EmotionRecord[]) || []
      );
    } catch (error) {
      console.error("Error fetching emotions:", error);
      throw new Error("감정 기록을 불러오는데 실패했습니다.");
    }
  },

  // 감정 기록 추가
  async addEmotionRecord(
    emotion: Omit<EmotionRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<string> {
    try {
      const emotionData = {
        user_id: emotion.userId,
        movie_title: emotion.movieTitle,
        emotion: emotion.emotion,
        emoji: emotion.emoji,
        text: emotion.text,
        intensity: emotion.intensity,
        tags: emotion.tags,
      };

      const { data, error } = await supabase
        .from("emotions")
        .insert([emotionData])
        .select()
        .single();

      if (error) throw error;

      // 고양이 경험치 추가
      await catService.addExperience(emotion.userId, "emotion", 10);

      return data.id;
    } catch (error) {
      console.error("Error adding emotion record:", error);
      throw new Error("감정 기록 추가에 실패했습니다.");
    }
  },

  // 감정 기록 업데이트
  async updateEmotionRecord(
    id: string,
    updates: Partial<EmotionRecord>
  ): Promise<void> {
    try {
      const updateData: any = {};

      if (updates.movieTitle !== undefined)
        updateData.movie_title = updates.movieTitle;
      if (updates.emotion !== undefined) updateData.emotion = updates.emotion;
      if (updates.emoji !== undefined) updateData.emoji = updates.emoji;
      if (updates.text !== undefined) updateData.text = updates.text;
      if (updates.intensity !== undefined)
        updateData.intensity = updates.intensity;
      if (updates.tags !== undefined) updateData.tags = updates.tags;

      updateData.updated_at = new Date().toISOString();

      const { error } = await supabase
        .from("emotions")
        .update(updateData)
        .eq("id", id);

      if (error) throw error;
    } catch (error) {
      console.error("Error updating emotion record:", error);
      throw new Error("감정 기록 수정에 실패했습니다.");
    }
  },

  // 감정 기록 삭제
  async deleteEmotionRecord(id: string): Promise<void> {
    try {
      const { error } = await supabase.from("emotions").delete().eq("id", id);

      if (error) throw error;
    } catch (error) {
      console.error("Error deleting emotion record:", error);
      throw new Error("감정 기록 삭제에 실패했습니다.");
    }
  },
};
