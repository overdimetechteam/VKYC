import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { WebRTCConnection } from '@/utils/WebRTCConnection';
import { useAuth } from '@/contexts/AuthContext';

interface SignalingMessage {
  type: 'offer' | 'answer' | 'ice-candidate';
  caseId: string;
  fromUserId: string;
  toUserId: string;
  payload: any;
}

export const useWebRTCSignaling = (caseId: string, remoteUserId: string) => {
  const { user } = useAuth();
  const [connectionState, setConnectionState] = useState<string>('disconnected');
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const webrtcRef = useRef<WebRTCConnection | null>(null);
  const channelRef = useRef<any>(null);

  useEffect(() => {
    if (!user?.id || !caseId || !remoteUserId) return;

    console.log('Setting up WebRTC signaling...', { caseId, remoteUserId });

    // Initialize WebRTC connection
    const webrtc = new WebRTCConnection();
    webrtcRef.current = webrtc;

    webrtc.initialize(
      (stream) => {
        console.log('Remote stream received');
        setRemoteStream(stream);
      },
      (state) => {
        console.log('Connection state:', state);
        setConnectionState(state);
      }
    );

    // Set up signaling channel using Supabase Realtime
    const channelName = `webrtc-${caseId}`;
    const channel = supabase.channel(channelName);
    channelRef.current = channel;

    channel
      .on('broadcast', { event: 'signaling' }, async ({ payload }) => {
        const message = payload as SignalingMessage;
        
        // Only process messages meant for this user
        if (message.toUserId !== user.id) return;

        console.log('Received signaling message:', message.type);

        try {
          switch (message.type) {
            case 'offer':
              const answer = await webrtc.createAnswer(message.payload);
              // Send answer back
              channel.send({
                type: 'broadcast',
                event: 'signaling',
                payload: {
                  type: 'answer',
                  caseId,
                  fromUserId: user.id,
                  toUserId: message.fromUserId,
                  payload: answer
                }
              });
              break;

            case 'answer':
              await webrtc.setRemoteDescription(message.payload);
              break;

            case 'ice-candidate':
              await webrtc.addIceCandidate(message.payload);
              break;
          }
        } catch (error) {
          console.error('Error processing signaling message:', error);
        }
      })
      .subscribe((status) => {
        console.log('Signaling channel status:', status);
      });

    return () => {
      console.log('Cleaning up WebRTC...');
      webrtc.disconnect();
      supabase.removeChannel(channel);
    };
  }, [user?.id, caseId, remoteUserId]);

  const startCall = async () => {
    if (!webrtcRef.current || !user?.id) return;

    console.log('Starting call...');
    
    try {
      // Start local stream
      const stream = await webrtcRef.current.startLocalStream(true, true);
      setLocalStream(stream);

      // Create and send offer
      const offer = await webrtcRef.current.createOffer();
      
      if (channelRef.current) {
        await channelRef.current.send({
          type: 'broadcast',
          event: 'signaling',
          payload: {
            type: 'offer',
            caseId,
            fromUserId: user.id,
            toUserId: remoteUserId,
            payload: offer
          }
        });
        console.log('Offer sent');
      }
    } catch (error) {
      console.error('Error starting call:', error);
      throw error;
    }
  };

  const endCall = () => {
    console.log('Ending call...');
    if (webrtcRef.current) {
      webrtcRef.current.disconnect();
    }
    setLocalStream(null);
    setRemoteStream(null);
    setConnectionState('disconnected');
  };

  const toggleVideo = (enabled: boolean) => {
    webrtcRef.current?.toggleVideo(enabled);
  };

  const toggleAudio = (enabled: boolean) => {
    webrtcRef.current?.toggleAudio(enabled);
  };

  return {
    localStream,
    remoteStream,
    connectionState,
    startCall,
    endCall,
    toggleVideo,
    toggleAudio
  };
};
