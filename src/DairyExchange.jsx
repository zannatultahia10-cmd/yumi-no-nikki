import { useEffect, useState, useCallback } from "react";
import {
  UserRound,
  Search,
  Send,
  Users,
  Mail,
  Check,
  X,
  Heart,
  Sparkles,
  RefreshCw,
  Camera,
  Trash2,
  ImagePlus,
  LogOut,
  Bell,
  Eye,
  ArrowLeft,
  ShieldBan,
  UserMinus,
  BookOpen,
} from "lucide-react";

import { supabase } from "./supabaseClient";
import "./DairyExchange.css";
import LetterExchange from "./LetterExchange";

export default function DairyExchange({ user, onLogout }) {
  const [profile, setProfile] = useState(null);
  const [editName, setEditName] = useState("");
  const [bio, setBio] = useState("");

  const [search, setSearch] = useState("");
  const [results, setResults] = useState([]);
  const [requests, setRequests] = useState([]);
  const [friends, setFriends] = useState([]);

  const [blockedUsers, setBlockedUsers] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [notification, setNotification] = useState("");
  const [activeTab, setActiveTab] = useState("discover");

  const [selectedFriend, setSelectedFriend] = useState(null);
  const [selectedDiary, setSelectedDiary] = useState(null);
  const [publicDiaries, setPublicDiaries] = useState([]);
  const [loadingDiaries, setLoadingDiaries] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
const [diaryReactions, setDiaryReactions] = useState([]);
const [reactionLoading, setReactionLoading] = useState(false);
const [diaryComments, setDiaryComments] = useState([]);
const [commentText, setCommentText] = useState("");
const [commentLoading, setCommentLoading] = useState(false);

  const showNotification = useCallback((text) => {
    setNotification(text);

    window.setTimeout(() => {
      setNotification((current) => current === text ? "" : current);
    }, 5000);
  }, []);

  // LOAD UNREAD LETTER COUNT
  const loadUnreadCount = useCallback(async () => {
    if (!user?.id) return;

    const { count, error } = await supabase
      .from("letters")
      .select("*", { count: "exact", head: true })
      .eq("recipient_id", user.id)
      .eq("is_read", false);

    if (!error) {
      setUnreadCount(count || 0);
    }
  }, [user?.id]);

  // LOAD BLOCKED USERS
  const loadBlockedUsers = async () => {
    const { data, error } = await supabase
      .from("blocked_users")
      .select("blocked_id")
      .eq("blocker_id", user.id);

    if (error) {
      console.error("Could not load blocked users:", error.message);
      return;
    }

    setBlockedUsers((data || []).map((item) => item.blocked_id));
  };

  // LOAD DASHBOARD
  const loadDashboard = async () => {
    if (!user?.id) return;

    setLoading(true);
    setMessage("");

    try {
      const { data: myProfile, error: profileError } =
        await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();

      if (profileError) throw profileError;

      setProfile(myProfile);
      setEditName(myProfile.display_name || "");
      setBio(myProfile.bio || "");

      await Promise.all([
        loadRequests(),
        loadFriends(),
        loadBlockedUsers(),
        loadUnreadCount(),
      ]);
    } catch (error) {
      setMessage(error.message || "Could not load your dashboard.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user?.id) loadDashboard();
  }, [user?.id]);

  // LOAD INCOMING FRIEND REQUESTS
  const loadRequests = async () => {
    const { data, error } = await supabase
      .from("friend_requests")
      .select("*")
      .eq("receiver_id", user.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const visibleRequests = (data || []).filter(
      (item) => !blockedUsers.includes(item.sender_id)
    );

    const senderIds = visibleRequests.map((item) => item.sender_id);

    if (!senderIds.length) {
      setRequests([]);
      return;
    }

    const { data: profiles, error: profilesError } =
      await supabase
        .from("profiles")
        .select("id, username, display_name, bio, avatar_url")
        .in("id", senderIds);

    if (profilesError) throw profilesError;

    setRequests(
      visibleRequests.map((request) => ({
        ...request,
        sender: profiles.find(
          (person) => person.id === request.sender_id
        ),
      }))
    );
  };

  // LOAD FRIENDS
  const loadFriends = async () => {
    const { data, error } = await supabase
      .from("friend_requests")
      .select("*")
      .eq("status", "accepted")
      .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`);

    if (error) throw error;

    const friendIds = (data || []).map((item) =>
      item.sender_id === user.id
        ? item.receiver_id
        : item.sender_id
    );

    if (!friendIds.length) {
      setFriends([]);
      return;
    }

    const { data: profiles, error: profilesError } =
      await supabase
        .from("profiles")
        .select("id, username, display_name, bio, avatar_url")
        .in("id", friendIds);

    if (profilesError) throw profilesError;

    setFriends(
      (profiles || []).filter(
        (person) => !blockedUsers.includes(person.id)
      )
    );
  };

  // PROFILE PICTURE UPLOAD
  const uploadAvatar = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setMessage("Please choose an image file.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setMessage("Image must be smaller than 5 MB.");
      return;
    }

    setUploading(true);
    setMessage("");

    try {
      const extension =
        file.name.split(".").pop()?.toLowerCase() || "jpg";

      const filePath = `${user.id}/${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(filePath, file, {
          contentType: file.type,
          cacheControl: "3600",
          upsert: false,
        });

      if (uploadError) throw uploadError;

      const { data: publicData } = supabase.storage
        .from("avatars")
        .getPublicUrl(filePath);

      const avatarUrl = publicData.publicUrl;

      const { data: updatedProfile, error: updateError } =
        await supabase
          .from("profiles")
          .update({ avatar_url: avatarUrl })
          .eq("id", user.id)
          .select()
                    .single();

      if (updateError) {
        await supabase.storage.from("avatars").remove([filePath]);
        throw updateError;
      }

      const oldUrl = profile?.avatar_url;
      setProfile(updatedProfile);

      const marker = "/storage/v1/object/public/avatars/";

      if (oldUrl?.includes(marker)) {
        const oldPath = decodeURIComponent(
          oldUrl.split(marker)[1].split("?")[0]
        );

        if (oldPath.startsWith(`${user.id}/`)) {
          await supabase.storage.from("avatars").remove([oldPath]);
        }
      }

      setMessage("Your new profile picture is ready! ♡");
    } catch (error) {
      setMessage(error.message || "Could not upload your picture.");
    } finally {
      setUploading(false);
    }
  };

  // REMOVE PROFILE PICTURE
  const removeAvatar = async () => {
    if (!profile?.avatar_url) return;

    setUploading(true);
    setMessage("");

    try {
      const oldUrl = profile.avatar_url;
      const marker = "/storage/v1/object/public/avatars/";

      const { data, error } = await supabase
        .from("profiles")
        .update({ avatar_url: null })
        .eq("id", user.id)
        .select()
        .single();

      if (error) throw error;

      setProfile(data);

      if (oldUrl.includes(marker)) {
        const oldPath = decodeURIComponent(
          oldUrl.split(marker)[1].split("?")[0]
        );

        if (oldPath.startsWith(`${user.id}/`)) {
          const { error: removeError } = await supabase.storage
            .from("avatars")
            .remove([oldPath]);

          if (removeError) {
            console.error("Avatar cleanup failed:", removeError);
          }
        }
      }

      setMessage("Profile picture removed.");
    } catch (error) {
      setMessage(error.message || "Could not remove picture.");
    } finally {
      setUploading(false);
    }
  };

  // SAVE PROFILE
  const saveProfile = async () => {
    if (!editName.trim()) {
      setMessage("Please enter your display name.");
      return;
    }

    setSaving(true);
    setMessage("");

    const { data, error } = await supabase
      .from("profiles")
      .update({
        display_name: editName.trim(),
        bio: bio.trim(),
      })
      .eq("id", user.id)
      .select()
      .single();

    if (error) {
      setMessage(error.message);
    } else {
      setProfile(data);
      setMessage("Your profile has been saved! ♡");
    }

    setSaving(false);
  };

  // SEARCH USERS
  const searchUsers = async () => {
    const term = search.trim().toLowerCase();

    if (term.length < 2) {
      setMessage("Enter at least 2 characters to search.");
      return;
    }

    setSearching(true);
    setMessage("");

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("id, username, display_name, bio, avatar_url")
        .ilike("username", `%${term}%`)
        .neq("id", user.id)
        .limit(20);

      if (error) throw error;

      const { data: sentRequests, error: sentError } =
        await supabase
          .from("friend_requests")
          .select("receiver_id, status")
          .eq("sender_id", user.id);

      if (sentError) throw sentError;

      const { data: receivedRequests, error: receivedError } =
        await supabase
          .from("friend_requests")
          .select("sender_id, status")
          .eq("receiver_id", user.id);

      if (receivedError) throw receivedError;

      const sent = sentRequests || [];
      const received = receivedRequests || [];

      const enriched = (data || [])
        .filter((person) => !blockedUsers.includes(person.id))
        .map((person) => {
          const outgoing =
            sent.find(
              (item) =>
                item.receiver_id === person.id &&
                item.status === "accepted"
            ) ||
            sent.find(
              (item) =>
                item.receiver_id === person.id &&
                item.status === "pending"
            );

          const incoming =
            received.find(
              (item) =>
                item.sender_id === person.id &&
                item.status === "accepted"
            ) ||
            received.find(
              (item) =>
                item.sender_id === person.id &&
                item.status === "pending"
            );

          return {
            ...person,
            relation:
              outgoing?.status === "accepted" ||
              incoming?.status === "accepted"
                ? "friends"
                : outgoing?.status === "pending"
                ? "sent"
                : incoming?.status === "pending"
                ? "received"
                : "none",
          };
        });

      setResults(enriched);
    } catch (error) {
      setMessage(error.message || "Search failed.");
    } finally {
      setSearching(false);
    }
  };

  // SEND FRIEND REQUEST
  
  // SEND FRIEND REQUEST
  const sendRequest = async (receiverId) => {
    setMessage("");

    let sentRequestId = null;
    let shouldSendNotification = false;

    // CHECK IF A REQUEST ALREADY EXISTS
    const { data: existingRequest, error: checkError } =
      await supabase
        .from("friend_requests")
        .select("id, status")
        .eq("sender_id", user.id)
        .eq("receiver_id", receiverId)
        .maybeSingle();

    if (checkError) {
      console.error("Request check failed:", checkError);
      setMessage(checkError.message);
      return;
    }

    // EXISTING REQUEST FOUND
    if (existingRequest) {
      if (existingRequest.status === "accepted") {
        setResults((previous) =>
          previous.map((person) =>
            person.id === receiverId
              ? { ...person, relation: "friends" }
              : person
          )
        );

        setMessage("You are already friends! ♡");
        return;
      }

      if (existingRequest.status === "pending") {
        setResults((previous) =>
          previous.map((person) =>
            person.id === receiverId
              ? { ...person, relation: "sent" }
              : person
          )
        );

        setMessage("Your friend request is already pending.");
        return;
      }

      // RESEND A PREVIOUSLY REJECTED REQUEST
      const { data: updatedRequest, error: updateError } =
        await supabase
          .from("friend_requests")
          .update({ status: "pending" })
          .eq("id", existingRequest.id)
          .select("id")
          .single();

      if (updateError) {
        console.error("Request resend failed:", updateError);
        setMessage(updateError.message);
        return;
      }

      sentRequestId = updatedRequest.id;
      shouldSendNotification = true;
    } else {
      // CREATE A NEW REQUEST
      const { data: newRequest, error: insertError } =
        await supabase
          .from("friend_requests")
          .insert({
            sender_id: user.id,
            receiver_id: receiverId,
            status: "pending",
          })
          .select("id")
          .single();

      if (insertError) {
        console.error("Friend request insert failed:", insertError);
        setMessage(insertError.message);
        return;
      }

      sentRequestId = newRequest.id;
      shouldSendNotification = true;
    }

    setResults((previous) =>
      previous.map((person) =>
        person.id === receiverId
          ? { ...person, relation: "sent" }
          : person
      )
    );

    setMessage("Friend request sent! ♡");

    // SEND PUSH NOTIFICATION
    if (shouldSendNotification && sentRequestId) {
      const { error: pushError } =
        await supabase.functions.invoke("push-send", {
          body: {
            friend_request_id: sentRequestId,
          },
        });

      if (pushError) {
        console.error("Friend request push failed:", pushError);
      }
    }
  };




  // CANCEL SENT FRIEND REQUEST
  const cancelRequest = async (receiverId) => {
    setMessage("");

     console.log("CANCEL DEBUG:", {
      currentUserId: user?.id,
      receiverId: receiverId,
    });

    const { data, error } = await supabase
      .from("friend_requests")
            .delete()
      .eq("sender_id", user.id)
      .eq("receiver_id", receiverId)
      .eq("status", "pending")
      .select("id");

    if (error) {
      console.error("Cancel request failed:", error);
      setMessage(error.message || "Could not cancel request.");
      return;
    }

    if (!data || data.length === 0) {
      console.error(
        "No pending friend request was deleted. Check the request status and DELETE RLS policy."
      );
      setMessage(
        "Request was not cancelled. Please check the friend_requests DELETE permission."
      );
      return;
    }

    setResults((previous) =>
      previous.map((person) =>
        person.id === receiverId
          ? { ...person, relation: "none" }
          : person
      )
    );

    setMessage("Friend request cancelled! ♡");
  };
 

  // ACCEPT OR REJECT REQUEST
  const respondRequest = async (requestId, status) => {
    setMessage("");

    const { error } = await supabase
      .from("friend_requests")
      .update({ status })
      .eq("id", requestId);

    if (error) {
      setMessage(error.message);
      return;
    }

    await Promise.all([loadRequests(), loadFriends()]);

    setMessage(
      status === "accepted"
        ? "Friend request accepted! ♡"
        : "Request declined."
    );
  };

  // OPEN FRIEND PROFILE AND LOAD PUBLIC DIARIES
  const openFriendProfile = async (friend) => {
    setSelectedFriend(friend);
    setPublicDiaries([]);
    setLoadingDiaries(true);

    const { data, error } = await supabase
      .from("diaries")

      .select(`
  id,
  title,
  content,
  created_at,
  updated_at,
  mood,
  tag,
  photo_url,
  comments_enabled
`)
      .eq("user_id", friend.id)
     .in("visibility", ["public", "friends"])
      .order("created_at", { ascending: false });

    if (error) {
      setMessage(error.message);
    } else {
      setPublicDiaries(data || []);
    }

    setLoadingDiaries(false);
  };

  // LOAD DIARY REACTIONS
const loadDiaryReactions = async (diaryId) => {
  if (!diaryId) return;

  const { data, error } = await supabase
    .from("diary_reactions")
    .select("id, user_id, reaction_type")
    .eq("diary_id", diaryId);

  if (error) {
    console.error("Could not load diary reactions:", error.message);
    return;
  }

  setDiaryReactions(data || []);
};

// LOAD DIARY COMMENTS
const loadDiaryComments = async (diaryId) => {
  if (!diaryId) return;

  const { data, error } = await supabase
    .from("diary_comments")
    .select(`
      id,
      user_id,
      content,
      created_at
    `)
    .eq("diary_id", diaryId)
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Could not load comments:", error.message);
    return;
  }

  const userIds = [...new Set((data || []).map((item) => item.user_id))];

  let profiles = [];

  if (userIds.length > 0) {
    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("id, username, display_name, avatar_url")
      .in("id", userIds);

    if (profileError) {
      console.error("Could not load comment profiles:", profileError.message);
    } else {
      profiles = profileData || [];
    }
  }

  setDiaryComments(
    (data || []).map((comment) => ({
      ...comment,
      author: profiles.find((person) => person.id === comment.user_id),
    }))
  );
};

// ADD, CHANGE OR REMOVE DIARY REACTION
const handleDiaryReaction = async (reactionType) => {
  if (!user?.id || !selectedDiary?.id || reactionLoading) return;

  setReactionLoading(true);
  setMessage("");

  try {
    const existingReaction = diaryReactions.find(
      (reaction) => reaction.user_id === user.id
    );

    // Remove the existing reaction first
    if (existingReaction) {
      const { error: deleteError } = await supabase
        .from("diary_reactions")
        .delete()
        .eq("id", existingReaction.id);

      if (deleteError) throw deleteError;
    }

    // Same reaction clicked: remove it
    if (existingReaction?.reaction_type === reactionType) {
      await loadDiaryReactions(selectedDiary.id);
      return;
    }

    // Add the new reaction
    const { error: insertError } = await supabase
      .from("diary_reactions")
      .insert({
        diary_id: selectedDiary.id,
        user_id: user.id,
        reaction_type: reactionType,
      });

    if (insertError) throw insertError;

    await loadDiaryReactions(selectedDiary.id);
  } catch (error) {
    setMessage(error.message || "Could not update reaction.");
  } finally {
    setReactionLoading(false);
  }
};

// LOAD REACTIONS WHEN A DIARY IS OPENED
useEffect(() => {
  if (selectedDiary?.id) {
    setDiaryReactions([]);
    loadDiaryReactions(selectedDiary.id);
    setDiaryComments([]);
loadDiaryComments(selectedDiary.id);
  } else {
    setDiaryReactions([]);
  }
}, [selectedDiary?.id]);

// ADD DIARY COMMENT
const addDiaryComment = async () => {
  const content = commentText.trim();

  if (!content || !selectedDiary?.id || commentLoading) return;

  setCommentLoading(true);
  setMessage("");

  try {
    const { error } = await supabase
      .from("diary_comments")
      .insert({
        diary_id: selectedDiary.id,
        user_id: user.id,
        content,
      });

    if (error) throw error;

    setCommentText("");
    await loadDiaryComments(selectedDiary.id);
  } catch (error) {
    setMessage(error.message || "Could not send comment.");
  } finally {
    setCommentLoading(false);
  }
};

// DELETE OWN COMMENT
const deleteDiaryComment = async (commentId) => {
  const confirmed = window.confirm("Delete this comment?");

  if (!confirmed) return;

  const { error } = await supabase
    .from("diary_comments")
    .delete()
    .eq("id", commentId)
    .eq("user_id", user.id);

  if (error) {
    setMessage(error.message || "Could not delete comment.");
    return;
  }

  setDiaryComments((previous) =>
    previous.filter((comment) => comment.id !== commentId)
  );
};

  // UNFRIEND
  const unfriendUser = async (friend) => {
    const confirmed = window.confirm(
      `Remove ${friend.display_name || friend.username} from your friends?`
    );

    if (!confirmed) return;

    setActionLoading(true);
    setMessage("");

    const { error } = await supabase
      .from("friend_requests")
      .delete()
      .eq("status", "accepted")
      .or(
        `and(sender_id.eq.${user.id},receiver_id.eq.${friend.id}),and(sender_id.eq.${friend.id},receiver_id.eq.${user.id})`
      );

    if (error) {
      setMessage(error.message);
    } else {
      setFriends((previous) =>
        previous.filter((item) => item.id !== friend.id)
      );

      setSelectedFriend(null);
      setMessage("Friendship removed.");
    }

    setActionLoading(false);
  };

  // BLOCK USER
  const blockUser = async (person) => {
    const confirmed = window.confirm(
      `Block ${person.display_name || person.username}? They will no longer be able to exchange letters with you.`
    );

    if (!confirmed) return;

    setActionLoading(true);
    setMessage("");

    const { error: blockError } = await supabase
      .from("blocked_users")
      .insert({
        blocker_id: user.id,
        blocked_id: person.id,
      });

    if (blockError) {
      setMessage(blockError.message);
      setActionLoading(false);
      return;
    }

    // Remove accepted friendship if it exists.
    const { error: friendshipError } = await supabase
      .from("friend_requests")
      .delete()
      .eq("status", "accepted")
      .or(
        `and(sender_id.eq.${user.id},receiver_id.eq.${person.id}),and(sender_id.eq.${person.id},receiver_id.eq.${user.id})`
      );

    if (friendshipError) {
      setMessage(
        "User blocked, but friendship cleanup failed: " +
          friendshipError.message
      );
    } else {
      setMessage("User blocked successfully.");
    }

    setBlockedUsers((previous) => [...previous, person.id]);
    setFriends((previous) =>
      previous.filter((item) => item.id !== person.id)
    );
    setResults((previous) =>
      previous.filter((item) => item.id !== person.id)
    );
    setRequests((previous) =>
      previous.filter((item) => item.sender_id !== person.id)
    );

    setSelectedFriend(null);
    setActionLoading(false);
  };

  // REALTIME FRIEND REQUESTS AND LETTER NOTIFICATIONS
  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel(`community-live-${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "friend_requests",
          filter: `receiver_id=eq.${user.id}`,
        },
        async (payload) => {
          if (payload.new?.status === "pending") {
            showNotification("💗 You received a new friend request!");
            await loadRequests();
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "letters",
          filter: `recipient_id=eq.${user.id}`,
        },
        () => {
          showNotification("💌 You received a new letter!");
          loadUnreadCount();
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "letters",
          filter: `recipient_id=eq.${user.id}`,
        },
        () => {
          loadUnreadCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id, loadUnreadCount, showNotification]);

  if (loading) {
    return (
      <div className="exchange-loading">
        <Sparkles />
        <p>Preparing your little letter world...</p>
      </div>
    );
  }

  return (
    <div className="exchange-dashboard">
      <header className="exchange-heading">
        <div>
          <span className="exchange-eyebrow">
            YUME NO NIKKI · ONLINE COMMUNITY
          </span>

          <h1>
            Diary Exchange <Heart size={25} />
          </h1>

          <p>A little world where strangers become pen pals.</p>
        </div>

        <button
          className="exchange-refresh"
          onClick={loadDashboard}
          title="Refresh"
        >
          <RefreshCw size={17} />
        </button>
      </header>

      {notification && (
        <div className="exchange-notification">
          <Bell size={18} />
          {notification}
          <button
            type="button"
            onClick={() => setNotification("")}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {message && (
        <div className="exchange-message">
          {message}
        </div>
      )}

      {/* PROFILE CARD */}
      <div className="exchange-profile">
        <div className="exchange-avatar-wrapper">
          <div className="exchange-avatar">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="Your profile" />
            ) : (
              <UserRound size={32} />
            )}
          </div>

          <label
            className="exchange-avatar-upload"
            title="Change profile picture"
          >
            {uploading ? (
              <RefreshCw size={15} className="exchange-spin" />
            ) : (
              <Camera size={15} />
            )}

            <input
              type="file"
              accept="image/*"
              onChange={uploadAvatar}
              disabled={uploading}
              hidden
            />
          </label>
        </div>

        <div className="exchange-profile-info">
          <span>YOUR LITTLE CORNER</span>
          <h2>{profile?.display_name || profile?.username}</h2>
          <p>@{profile?.username}</p>
        </div>

        <div className="exchange-profile-count">
          <Users size={19} />
          <strong>{friends.length}</strong>
          <span>Friends</span>
        </div>
      </div>

      {/* PROFILE EDIT */}
      <section className="exchange-edit">
        <h3>
          <Sparkles size={18} /> My Profile
        </h3>

        <div className="exchange-picture-controls">
          <div className="exchange-picture-preview">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="Profile preview" />
            ) : (
              <UserRound size={25} />
            )}
          </div>

          <div className="exchange-picture-actions">
            <strong>Profile Picture</strong>
            <span>Choose a picture that represents you.</span>

            <div>
              <label className="exchange-picture-button">
                <ImagePlus size={15} />
                {uploading ? "Uploading..." : "Upload Photo"}

                <input
                  type="file"
                  accept="image/*"
                  onChange={uploadAvatar}
                  disabled={uploading}
                  hidden
                />
              </label>

              {profile?.avatar_url && (
                <button
                  type="button"
                  className="exchange-remove-picture"
                  onClick={removeAvatar}
                  disabled={uploading}
                >
                  <Trash2 size={15} /> Remove
                </button>
              )}
            </div>
          </div>
        </div>

        <label>Username</label>
        <input value={profile?.username || ""} disabled readOnly />

        <label>Display Name</label>
        <input
          value={editName}
          onChange={(event) => setEditName(event.target.value)}
          maxLength={40}
          placeholder="Your display name"
        />

        <label>About Me</label>
        <textarea
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          maxLength={250}
          placeholder="Write a little introduction about yourself..."
          rows={3}
        />

        <button onClick={saveProfile} disabled={saving}>
          {saving ? "Saving..." : "Save Profile"}
        </button>

        <button
          type="button"
          className="exchange-logout"
          onClick={onLogout}
        >
          <LogOut size={17} />
          Logout
        </button>
      </section>

      {/* TABS */}
      <nav className="exchange-tabs">
        <button
          className={activeTab === "discover" ? "active" : ""}
          onClick={() => {
            setSelectedFriend(null);
            setActiveTab("discover");
          }}
        >
          <Search size={17} /> Find Friends
        </button>

        <button
          className={activeTab === "requests" ? "active" : ""}
          onClick={() => {
            setSelectedFriend(null);
            setActiveTab("requests");
          }}
        >
          <Mail size={17} /> Requests

          {requests.length > 0 && (
            <span className="exchange-count">
              {requests.length}
            </span>
          )}
        </button>

        <button
          className={activeTab === "friends" ? "active" : ""}
          onClick={() => {
            setSelectedFriend(null);
            setActiveTab("friends");
          }}
        >
          <Users size={17} /> My Friends
        </button>

        <button
          className={activeTab === "letters" ? "active" : ""}
          onClick={() => {
            setSelectedFriend(null);
            setActiveTab("letters");
          }}
        >
          <Mail size={17} /> Letters

          {unreadCount > 0 && (
            <span className="exchange-count exchange-unread-count">
              {unreadCount}
            </span>
          )}
        </button>
      </nav>

      {/* FRIEND PROFILE VIEW */}
      {selectedFriend && (
        <section className="exchange-section exchange-friend-profile">
          <button
            className="exchange-back-button"
            onClick={() => setSelectedFriend(null)}
          >
            <ArrowLeft size={17} /> Back
          </button>

          <div className="exchange-friend-profile-header">
            <div className="exchange-user-avatar exchange-large-avatar">
              {selectedFriend.avatar_url ? (
                <img src={selectedFriend.avatar_url} alt="" />
              ) : (
                <UserRound size={32} />
              )}
            </div>

            <h2>
              {selectedFriend.display_name ||
                selectedFriend.username}
            </h2>

            <span>@{selectedFriend.username}</span>

            <p>
              {selectedFriend.bio || "A little mystery waiting to be discovered. ♡"}
            </p>
          </div>

          <div className="exchange-friend-actions">
            <button
              type="button"
              className="exchange-unfriend-button"
              disabled={actionLoading}
              onClick={() => unfriendUser(selectedFriend)}
            >
              <UserMinus size={16} /> Unfriend
            </button>

            <button
              type="button"
              className="exchange-block-button"
              disabled={actionLoading}
              onClick={() => blockUser(selectedFriend)}
            >
              <ShieldBan size={16} /> Block
            </button>
          </div>

          <div className="exchange-public-diaries">
           
           {selectedDiary ? (
  <div className="exchange-diary-detail">

    <button
      type="button"
      className="exchange-back-button"
      onClick={() => setSelectedDiary(null)}
    >
      <ArrowLeft size={17} /> Back to diaries
    </button>

    <span>
      {selectedDiary.created_at
        ? new Date(selectedDiary.created_at).toLocaleDateString()
        : ""}
    </span>

    <h2>
      {selectedDiary.title || "Untitled Diary"}
    </h2>

    {selectedDiary.mood && (
      <p className="exchange-diary-mood">
        ♡ {selectedDiary.mood}
      </p>
    )}

    {selectedDiary.tag && (
      <p className="exchange-diary-tag">
        ✿ {selectedDiary.tag}
      </p>
    )}

    {selectedDiary.photo_url && (
      <img
        src={selectedDiary.photo_url}
        alt="Diary memory"
        className="exchange-diary-photo"
      />
    )}

    <p className="exchange-diary-full-content">
      {selectedDiary.content}
    </p>

<div className="exchange-diary-reactions">
  {[
    { type: "heart", symbol: "♡", label: "Heart" },
    { type: "hug", symbol: "🫂", label: "Hug" },
    { type: "flower", symbol: "✿", label: "Flower" },
    { type: "star", symbol: "★", label: "Star" },
  ].map((reaction) => {
    const count = diaryReactions.filter(
      (item) => item.reaction_type === reaction.type
    ).length;

    const selected = diaryReactions.some(
      (item) =>
        item.user_id === user.id &&
        item.reaction_type === reaction.type
    );

    return (
      <button
        type="button"
        key={reaction.type}
        className={`exchange-reaction-button ${
          selected ? "selected" : ""
        }`}
        onClick={() => handleDiaryReaction(reaction.type)}
        disabled={reactionLoading}
        aria-label={reaction.label}
      >
        <span>{reaction.symbol}</span>
        <span>{count}</span>
      </button>
    );
  })}
   </div>
{/* DIARY COMMENTS */}
<div className="exchange-diary-comments">
  <h3>♡ Little Conversations</h3>

 
      <div className="exchange-comment-form">
        <textarea
          value={commentText}
          onChange={(event) => setCommentText(event.target.value)}
          placeholder="Leave a little lovely message..."
          rows={3}
          maxLength={1000}
          disabled={commentLoading}
        />

        <button
          type="button"
          onClick={addDiaryComment}
          disabled={commentLoading || !commentText.trim()}
        >
          <Send size={15} />
          {commentLoading ? "Sending..." : "Send Comment"}
        </button>
      </div>

      <div className="exchange-comment-list">
        {diaryComments.length === 0 ? (
          <p className="exchange-no-comments">
            No comments yet. Be the first to leave a little love. ♡
          </p>
        ) : (
          diaryComments.map((comment) => (
            <div className="exchange-comment" key={comment.id}>
              <div className="exchange-comment-avatar">
                {comment.author?.avatar_url ? (
                  <img src={comment.author.avatar_url} alt="" />
                ) : (
                  <UserRound size={18} />
                )}
              </div>

              <div className="exchange-comment-content">
                <strong>
                  {comment.author?.display_name ||
                    comment.author?.username ||
                    "Someone"}
                </strong>

                <span>
                  {comment.created_at
                    ? new Date(comment.created_at).toLocaleDateString()
                    : ""}
                </span>

                <p>{comment.content}</p>
              </div>

              {comment.user_id === user.id && (
                <button
                  type="button"
                  className="exchange-delete-comment"
                  onClick={() => deleteDiaryComment(comment.id)}
                  title="Delete comment"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          ))
        )}
      </div>
   
</div>

  </div>
) : (
  <>
    <h3>
      <BookOpen size={19} /> Public Diaries
    </h3>

    {loadingDiaries ? (
      <div className="exchange-empty">
        <RefreshCw size={24} />
        <p>Opening public diaries...</p>
      </div>
    ) : publicDiaries.length === 0 ? (
      <div className="exchange-empty">
        <BookOpen size={28} />
        <p>No public diaries shared yet.</p>
      </div>
    ) : (
      publicDiaries.map((diary) => (
        <article
          className="exchange-diary-card"
          key={diary.id}
          onClick={() => setSelectedDiary(diary)}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              setSelectedDiary(diary);
            }
          }}
        >
          <span>
            {diary.created_at
              ? new Date(diary.created_at).toLocaleDateString()
              : ""}
          </span>

          <h4>{diary.title || "Untitled Diary"}</h4>

          <p>{diary.content}</p>
        </article>
      ))
    )}
  </>
)}     
</div>
        </section>
      )}

      
      {/* DISCOVER */}
      {activeTab === "discover" && !selectedFriend && (
        <section className="exchange-section">
          <h3>Find your pen pals ✉</h3>
          <p>Search people by their username.</p>

          <div className="exchange-search">
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              onKeyDown={(event) =>
                event.key === "Enter" && searchUsers()
              }
              placeholder="Search username..."
            />

            <button onClick={searchUsers} disabled={searching}>
              <Search size={18} />
              {searching ? "Searching..." : "Search"}
            </button>
          </div>

          <div className="exchange-user-list">
            {results.map((person) => (
              <div className="exchange-user" key={person.id}>
                <div className="exchange-user-avatar">
                  {person.avatar_url ? (
                    <img src={person.avatar_url} alt="" />
                  ) : (
                    <UserRound size={22} />
                  )}
                </div>

                <div className="exchange-user-info">
                  <strong>
                    {person.display_name || person.username}
                  </strong>

                  <span>@{person.username}</span>

                  {person.bio && <p>{person.bio}</p>}
                </div>

                <button
                  type="button"
                  className="exchange-view-profile"
                  onClick={() => openFriendProfile(person)}
                  title="View profile"
                >
                  <Eye size={16} />
                </button>

                {person.relation === "friends" ? (
                  <span className="exchange-status">Friends ♡</span>
                ) : person.relation === "sent" ? (
                  <button
                    type="button"
                    className="exchange-status"
                    onClick={() => cancelRequest(person.id)}
                  >
                    Requested · Cancel
                  </button>
                ) : person.relation === "received" ? (
                  <button
                    className="exchange-add"
                    onClick={() => setActiveTab("requests")}
                  >
                    View Request
                  </button>
                ) : (
                  <button
                    className="exchange-add"
                    onClick={() => sendRequest(person.id)}
                  >
                    <Send size={15} /> Add
                  </button>
                )}
              </div>
            ))}

            {results.length === 0 && (
              <div className="exchange-empty">
                <Search size={28} />
                <p>
                  Search for someone to meet your new pen pal.
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* REQUESTS */}
      {activeTab === "requests" && !selectedFriend && (
        <section className="exchange-section">
          <h3>Friend Requests ♡</h3>

          {requests.length === 0 ? (
            <div className="exchange-empty">
              <Mail size={28} />
              <p>No pending requests yet.</p>
            </div>
          ) : (
            requests.map((request) => (
              <div className="exchange-user" key={request.id}>
                <div className="exchange-user-avatar">
                  {request.sender?.avatar_url ? (
                    <img
                      src={request.sender.avatar_url}
                      alt=""
                    />
                  ) : (
                    <UserRound size={22} />
                  )}
                </div>

                <div className="exchange-user-info">
                  <strong>
                    {request.sender?.display_name ||
                      request.sender?.username ||
                      "Someone"}
                  </strong>

                  <span>@{request.sender?.username}</span>
                </div>

                <button
                  className="exchange-view-profile"
                  onClick={() =>
                    request.sender &&
                    openFriendProfile(request.sender)
                  }
                  title="View profile"
                >
                  <Eye size={16} />
                </button>

                <button
                  className="exchange-accept"
                  onClick={() =>
                    respondRequest(request.id, "accepted")
                  }
                >
                  <Check size={16} /> Accept
                </button>

                <button
                  className="exchange-decline"
                  onClick={() =>
                    respondRequest(request.id, "rejected")
                  }
                >
                  <X size={16} />
                </button>
              </div>
            ))
          )}
        </section>
      )}

      {/* FRIENDS */}
      {activeTab === "friends" && !selectedFriend && (
        <section className="exchange-section">
          <h3>My Pen Pals ♡</h3>

          {friends.length === 0 ? (
            <div className="exchange-empty">
              <Users size={28} />
              <p>
                Your friends will appear here after accepting requests.
              </p>
            </div>
          ) : (
            friends.map((friend) => (
              <div className="exchange-user" key={friend.id}>
                <div className="exchange-user-avatar">
                  {friend.avatar_url ? (
                    <img src={friend.avatar_url} alt="" />
                  ) : (
                    <UserRound size={22} />
                  )}
                </div>

                <div className="exchange-user-info">
                  <strong>
                    {friend.display_name || friend.username}
                  </strong>

                  <span>@{friend.username}</span>

                  {friend.bio && <p>{friend.bio}</p>}
                </div>

                <button
                  type="button"
                  className="exchange-view-profile"
                  onClick={() => openFriendProfile(friend)}
                  title="View profile"
                >
                  <Eye size={16} />
                </button>

                <span className="exchange-status">Pen Pal ♡</span>
              </div>
            ))
          )}
        </section>
      )}

      {/* LETTER EXCHANGE */}
      {activeTab === "letters" && !selectedFriend && (
        <LetterExchange
          user={user}
          friends={friends}
        />
      )}

      <footer className="exchange-footer">
        <span>✿</span>
        Every friendship begins with a little hello.
        <span>✿</span>
      </footer>
    </div>
  );
}