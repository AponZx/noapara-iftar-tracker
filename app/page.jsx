'use client'
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

// Setup Supabase (Replace with your keys)
const supabaseUrl = 'https://ypfqsrlioijvgfvasxfp.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlwZnFzcmxpb2lqdmdmdmFzeGZwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIxMDk5NDQsImV4cCI6MjA4NzY4NTk0NH0.igpTGhXVfE4kVdUmFlJvxcd0zJMJ80ls2-Pd2Dokl9w';
const supabase = createClient(supabaseUrl, supabaseKey);

export default function NoaparaIftarTracker() {
  const [showPopup, setShowPopup] = useState(false);
  const [iftars, setIftars] = useState([]);
  const [comments, setComments] = useState({});
  const [newComment, setNewComment] = useState('');
  const[activeCommentSection, setActiveCommentSection] = useState(null);
  
  const [formData, setFormData] = useState({ 
    mosque_name: '', location: '', iftar_date: '', iftar_time: '', 
    has_biriyani: false, has_tehari: false, has_khichuri: false, other_items: '' 
  });

  // Fetch data and listen for real-time updates
  useEffect(() => {
    fetchIftars();
    fetchComments();

    const iftarChannel = supabase.channel('iftar_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'iftar_info' }, () => fetchIftars())
      .subscribe();

    const commentChannel = supabase.channel('comment_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, () => fetchComments())
      .subscribe();

    return () => {
      supabase.removeChannel(iftarChannel);
      supabase.removeChannel(commentChannel);
    };
  },[]);

  const fetchIftars = async () => {
    const { data } = await supabase.from('iftar_info').select('*').order('created_at', { ascending: false });
    if (data) setIftars(data);
  };

  const fetchComments = async () => {
    const { data } = await supabase.from('comments').select('*').order('created_at', { ascending: true });
    if (data) {
      const groupedComments = {};
      data.forEach(c => {
        if (!groupedComments[c.iftar_id]) groupedComments[c.iftar_id] = [];
        groupedComments[c.iftar_id].push(c);
      });
      setComments(groupedComments);
    }
  };

  const submitData = async () => {
    await supabase.from('iftar_info').insert([formData]);
    setShowPopup(false);
    setFormData({ mosque_name: '', location: '', iftar_date: '', iftar_time: '', has_biriyani: false, has_tehari: false, has_khichuri: false, other_items: '', acceptedWarning: false });
  };

  const vote = async (id, type) => {
    const field = type === 'true' ? 'true_votes' : 'false_votes';
    const current = iftars.find(i => i.id === id)[field];
    await supabase.from('iftar_info').update({[field]: current + 1 }).eq('id', id);
  };

  const submitComment = async (iftar_id) => {
    if (!newComment.trim()) return;
    await supabase.from('comments').insert([{ iftar_id, comment_text: newComment }]);
    setNewComment('');
  };

  return (
    <div className="min-h-screen bg-[#f4fdf8] text-gray-800 p-4 sm:p-6 font-sans">
      <header className="max-w-2xl mx-auto text-center py-6 bg-gradient-to-r from-green-600 to-emerald-500 text-white rounded-2xl shadow-xl mb-6">
        <h1 className="text-3xl font-extrabold tracking-wide">🌙 নওয়াপাড়া ইফতার ট্রাকার</h1>
        <p className="mt-2 text-sm md:text-base font-medium opacity-90">কোথায় কী ইফতার দিচ্ছে, লাইভ জেনে নিন</p>
      </header>

      <div className="max-w-2xl mx-auto">
        <button onClick={() => setShowPopup(true)} className="w-full bg-orange-500 text-white font-bold py-4 rounded-xl shadow-lg hover:bg-orange-600 active:scale-95 transition-all mb-8 text-lg">
          + নতুন ইফতারের তথ্য যোগ করুন
        </button>

        {/* Iftar Feed */}
        <div className="space-y-6">
          {iftars.map(iftar => (
            <div key={iftar.id} className="bg-white p-5 rounded-2xl shadow-md border-l-4 border-emerald-500">
              <h2 className="text-2xl font-bold text-emerald-800">🕌 {iftar.mosque_name}</h2>
              <p className="text-sm text-gray-600 mt-2 font-medium">
                📍 {iftar.location} <br/> 📅 {iftar.iftar_date} | ⏰ {iftar.iftar_time}
              </p>
              
              <div className="flex gap-2 mt-4 flex-wrap">
                {iftar.has_biriyani && <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold border border-red-200">বিরিয়ানি 🍛</span>}
                {iftar.has_tehari && <span className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-xs font-bold border border-yellow-200">তেহারি 🥘</span>}
                {iftar.has_khichuri && <span className="bg-orange-100 text-orange-800 px-3 py-1 rounded-full text-xs font-bold border border-orange-200">খিচুড়ি 🍲</span>}
              </div>
              {iftar.other_items && <p className="mt-3 text-sm bg-gray-50 p-2 rounded-lg border"><b>অন্যান্য:</b> {iftar.other_items}</p>}

              {/* Voting System */}
              <div className="flex gap-3 mt-5 border-t pt-4">
                <button onClick={() => vote(iftar.id, 'true')} className="flex-1 bg-green-50 hover:bg-green-100 text-green-700 py-2 rounded-lg border border-green-200 text-sm font-bold transition">
                  ✅ সত্য ({iftar.true_votes})
                </button>
                <button onClick={() => vote(iftar.id, 'false')} className="flex-1 bg-red-50 hover:bg-red-100 text-red-700 py-2 rounded-lg border border-red-200 text-sm font-bold transition">
                  ❌ মিথ্যা ({iftar.false_votes})
                </button>
              </div>

              {/* Comment Toggle */}
              <button 
                onClick={() => setActiveCommentSection(activeCommentSection === iftar.id ? null : iftar.id)} 
                className="w-full mt-3 text-emerald-600 text-sm font-bold text-left hover:underline">
                💬 মতামত দেখুন ({comments[iftar.id]?.length || 0})
              </button>

              {/* Comments Section */}
              {activeCommentSection === iftar.id && (
                <div className="mt-3 bg-gray-50 p-3 rounded-xl border border-gray-100">
                  <div className="max-h-32 overflow-y-auto mb-3 space-y-2">
                    {comments[iftar.id]?.map(c => (
                      <p key={c.id} className="text-xs text-gray-700 bg-white p-2 rounded shadow-sm border border-gray-100">
                        {c.comment_text}
                      </p>
                    ))}
                    {!comments[iftar.id] && <p className="text-xs text-gray-400">কোনো মতামত নেই।</p>}
                  </div>
                  <div className="flex gap-2">
                    <input type="text" placeholder="আপনার মতামত লিখুন..." className="flex-1 text-sm p-2 border rounded-lg outline-none focus:border-emerald-500" value={newComment} onChange={e => setNewComment(e.target.value)} />
                    <button onClick={() => submitComment(iftar.id)} className="bg-emerald-600 text-white px-3 py-2 rounded-lg text-sm font-bold">সেন্ড</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Heart-Touching Popup & Form */}
      {showPopup && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative overflow-hidden">
            {!formData.acceptedWarning ? (
              <div className="text-center">
                <div className="bg-red-100 w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-4">
                  <span className="text-3xl">🙏</span>
                </div>
                <h3 className="text-2xl font-extrabold text-red-600 mb-3">দয়া করে সঠিক তথ্য দিন!</h3>
                <p className="text-sm text-gray-700 mb-6 leading-relaxed text-justify bg-red-50 p-4 rounded-xl border border-red-100">
                  প্রিয় ভাই/বোন, আমাদের সার্ভার স্পেস এবং এই ওয়েবসাইট চালানোর সামর্থ্য খুবই সীমিত। আপনার দেওয়া একটি ভুল তথ্যের কারণে হয়তো রোজাদার কোনো মানুষ অনেক কষ্ট করে ওই মসজিদে গিয়ে হতাশ হবেন, ইফতারের সময় তাদের মূল্যবান সময় নষ্ট হবে। রোজার মাসে কাউকে কষ্ট দেওয়া মোটেও কাম্য নয়। আসুন, সঠিক তথ্য দিয়ে রোজাদারদের সাহায্য করি। আল্লাহ আমাদের এই ছোট চেষ্টাকে কবুল করুন। আমিন। ❤️‍🩹
                </p>
                <div className="flex gap-3">
                  <button onClick={() => setShowPopup(false)} className="flex-1 bg-gray-200 text-gray-700 font-bold py-3 rounded-xl">বাতিল</button>
                  <button onClick={() => setFormData({...formData, acceptedWarning: true})} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3 rounded-xl shadow-md transition">
                    আমি কথা দিচ্ছি 
                  </button>
                </div>
              </div>
            ) : (
              <div className="animate-fade-in">
                <h3 className="text-xl font-bold mb-5 text-center text-emerald-800">ইফতারের তথ্য দিন</h3>
                
                <div className="space-y-3">
                  <input type="text" placeholder="মসজিদের নাম" className="w-full p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500" onChange={e => setFormData({...formData, mosque_name: e.target.value})} />
                  <input type="text" placeholder="অবস্থান (লোকেশন)" className="w-full p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500" onChange={e => setFormData({...formData, location: e.target.value})} />
                  
                  <div className="flex gap-3">
                    <input type="date" className="w-1/2 p-3 border border-gray-300 rounded-xl text-gray-600" onChange={e => setFormData({...formData, iftar_date: e.target.value})} />
                    <input type="time" className="w-1/2 p-3 border border-gray-300 rounded-xl text-gray-600" onChange={e => setFormData({...formData, iftar_time: e.target.value})} />
                  </div>
                  
                  <div className="bg-gray-50 p-3 rounded-xl border border-gray-200">
                    <p className="text-sm font-bold text-gray-600 mb-2">প্রধান আইটেম (টিক দিন):</p>
                    <div className="flex gap-4 flex-wrap">
                      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="w-4 h-4 accent-emerald-600" onChange={e => setFormData({...formData, has_biriyani: e.target.checked})} /> বিরিয়ানি</label>
                      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="w-4 h-4 accent-emerald-600" onChange={e => setFormData({...formData, has_tehari: e.target.checked})} /> তেহারি</label>
                      <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="w-4 h-4 accent-emerald-600" onChange={e => setFormData({...formData, has_khichuri: e.target.checked})} /> খিচুড়ি</label>
                    </div>
                  </div>
                  
                  <textarea placeholder="অন্যান্য আইটেম (যেমন: ছোলা, মুড়ি, খেজুর)" className="w-full p-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 h-20 resize-none" onChange={e => setFormData({...formData, other_items: e.target.value})}></textarea>
                </div>
                
                <div className="flex gap-3 mt-5">
                  <button onClick={() => setShowPopup(false)} className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-xl font-bold">বাতিল</button>
                  <button onClick={submitData} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-xl font-bold shadow-md transition">যোগ করুন</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}