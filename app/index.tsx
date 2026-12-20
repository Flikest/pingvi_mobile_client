import { createChannel } from "@/api/channels";
import { getCachedStartСommunitiesSnapshot, GetStartMyChats, setCachedStartСommunitiesSnapshot } from "@/api/chats";
import { createGroup } from "@/api/groups";
import { ActionModal, modalType } from "@/components/ui/modals/ActionModal";
import { Channel, CreateChannelRequest } from "@/dto/channels";
import { CreateGroup, Group } from "@/dto/group";
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { linkTo } from "expo-router/build/global-state/routing";
import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { ChatView } from "../components/ui/chatView/ChatView";
import { CommunitiesList } from "../components/ui/communities/communities";
import { Header } from "../components/ui/header/header";
import { StartСommunitiesData } from "../dto/chats";
import { getChatId, useStartMyChatsStore } from "../store/useStartMyChatsStore";

export enum TapBarType {
    HOME,
    RECOMENDED_ASSETS,
    COUNTRY_INFO
}

export const TapBarTypeConfig: Record<TapBarType, { chapter: () => React.ReactNode }> = {
    [TapBarType.HOME]: { chapter: () => null },
    [TapBarType.RECOMENDED_ASSETS]: { chapter: () => null },
    [TapBarType.COUNTRY_INFO]: { chapter: () => null },
};

export default function IndexScreen() {
    const { chats, loading, setChats, setLoading, setError, updateChat, setActiveChatId } = useStartMyChatsStore();
    const [currentChatId, setCurrentChatId] = useState<string>("main");
    const [currentChatData, setCurrentChatData] = useState<StartСommunitiesData | null>(null);
    const [showActionModal, setShowActionModal] = useState(false);

    const chatsMap = useMemo<Record<string, StartСommunitiesData>>(() => {
        return chats.reduce((acc, chat) => {
            acc[getChatId(chat)] = chat;
            return acc;
        }, {} as Record<string, StartСommunitiesData>);
    }, [chats]);

    useEffect(() => {
        let isMounted = true;

        const init = async () => {
            try {
                const local = await getCachedStartСommunitiesSnapshot();

                if (local && isMounted) {
                    setChats(local);
                }

                setLoading(true);
                try {
                    const communities = await GetStartMyChats();

                    if (communities === null) {
                        setChats([]);
                    } else {
                        setChats(communities);
                        if (isMounted) {
                            setCachedStartСommunitiesSnapshot(communities);
                        }
                    }
                } catch (error) {
                    console.error(error);

                    const redirectTo = (error as { redirectTo?: string })?.redirectTo;
                    if (redirectTo) {
                        linkTo('/login');
                        return;
                    }

                    setError(String(error));
                } finally {
                    if (isMounted) {
                        setLoading(false);
                    }
                }
            } finally {
                if (isMounted) {
                    console.log("🚀 init done");
                }
            }
        };

        init();

        return () => {
            isMounted = false;
        };
    }, []);

    useEffect(() => {
      console.log("[IndexScreen] chatsMap keys:", Object.keys(chatsMap));
    }, [chatsMap]);


    const createChannelCommunity = (body: CreateChannelRequest): Promise<Channel> => {
        return createChannel(body);
    };

    const createGroupCommunity = (body: CreateGroup): Promise<Group> => {
        return createGroup(body);
    };

    const handleCommunityClick = (community: StartСommunitiesData) => {
        const id = getChatId(community);
        updateChat(id, { unread_messages: 0 });
        setActiveChatId(id);
        setCurrentChatData(community);
        setCurrentChatId(community.communities.id);
    };

    const handleBack = () => {
        setActiveChatId(null);
        setCurrentChatId("main");
        setCurrentChatData(null);
    };

    return (
        <View style={{ flex: 1, backgroundColor: '#0a0c10' }}>
            {currentChatId === "main" && <Header isSyncing={loading} />}

            <View style={{ flex: 1 }}>
                {currentChatId !== "main" && currentChatData ? (
                    <ChatView
                        type={currentChatData.type}
                        community={currentChatData.communities}
                        onBack={handleBack}
                    />
                ) : (
                    <CommunitiesList
                      communities={chatsMap}
                      isLoading={loading && chats.length === 0}
                      onClick={handleCommunityClick}
                      createChannel={createChannelCommunity}
                      createGroup={createGroupCommunity}
                    />
                )}

                <ActionModal
                    type={modalType.high}
                    icon={<FontAwesome name="linux" size={24} color="black" />}
                    message={"You got kicked out of the wankers channel"}
                    visible={showActionModal}
                    onClose={() => setShowActionModal(false)}
                    onOk={() => setShowActionModal(false)}
                />
            </View>
        </View>
    );
}
