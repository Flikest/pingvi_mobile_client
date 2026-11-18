import { readFileSync, writeFileSync } from 'fs';
const p = '/home/viktor/Desktop/PingVi_frontend/components/ui/modals/groupSettings.tsx';
let s = readFileSync(p, 'utf8');
const i = s.indexOf('const styles = StyleSheet.create({');
const j = s.indexOf('});\n', i);
if (i < 0 || j < 0) { console.error('not found'); process.exit(1); }
const head = s.slice(0, i);
const tail = s.slice(j + 4);
const newStyles = `const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        justifyContent: 'flex-start',
        alignItems: 'flex-end',
        paddingTop: 60,
        paddingRight: 16,
    },
    modalContainer: {
        backgroundColor: '#1e252f',
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#2a323d',
        width: '100%',
        maxWidth: 520,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: 1,
        borderBottomColor: '#2a323d',
    },
    title: {
        fontSize: 18,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
    },
    closeButton: {
        padding: 6,
    },
    tabs: {
        flexDirection: 'row',
        paddingHorizontal: 12,
        paddingVertical: 8,
        gap: 8,
    },
    tab: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.03)',
    },
    tabActive: {
        backgroundColor: 'rgba(78, 205, 196, 0.12)',
    },
    tabText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#8b8f9c',
    },
    tabTextActive: {
        color: '#4ecdc4',
        fontWeight: '600',
    },
    contentContainer: {
        padding: 16,
        paddingBottom: 28,
    },
    sectionHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
    },
    sectionTitle: {
        fontSize: 15,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
    },
    sectionContent: {
        gap: 12,
    },
    listItem: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#14181f',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.05)',
        borderRadius: 12,
        paddingVertical: 12,
        paddingHorizontal: 14,
    },
    listItemLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
        minWidth: 0,
    },
    itemIconWrapper: {
        width: 38,
        height: 38,
        borderRadius: 10,
        backgroundColor: 'rgba(78, 205, 196, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    itemInfo: {
        flex: 1,
        minWidth: 0,
    },
    itemTitle: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#ffffff',
        fontWeight: '600',
    },
    itemHint: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 40,
        gap: 10,
    },
    emptyText: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
    },
    textInput: {
        backgroundColor: '#0f1219',
        borderWidth: 1,
        borderColor: 'rgba(255, 255, 255, 0.08)',
        borderRadius: 8,
        paddingHorizontal: 10,
        paddingVertical: 8,
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#e1e8f0',
    },
    membersList: {
        flex: 1,
    },
    membersListContent: {
        paddingTop: 4,
    },
    memberItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255, 255, 255, 0.05)',
    },
    memberAvatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#0f1219',
    },
    memberInfo: {
        flex: 1,
        minWidth: 0,
    },
    memberName: {
        fontSize: 14,
        fontFamily: 'MyCustomFont',
        color: '#e1e8f0',
        fontWeight: '600',
    },
    memberBadges: {
        flexDirection: 'row',
        gap: 6,
        marginTop: 4,
    },
    memberBadge: {
        fontSize: 10,
        fontFamily: 'MyCustomFont',
        color: '#4ecdc4',
        backgroundColor: 'rgba(78, 205, 196, 0.15)',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 6,
    },
    memberBadgeDisabled: {
        color: '#ff6b6b',
        backgroundColor: 'rgba(255, 107, 107, 0.15)',
    },
    hintText: {
        fontSize: 12,
        fontFamily: 'MyCustomFont',
        color: '#6b7280',
        marginBottom: 12,
        lineHeight: 16,
    },
    actionButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#4ecdc4',
        borderWidth: 1,
        borderColor: '#4ecdc4',
        borderRadius: 12,
        paddingVertical: 12,
        paddingHorizontal: 14,
    },
    actionButtonText: {
        fontSize: 13,
        fontFamily: 'MyCustomFont',
        color: '#0a0c10',
        fontWeight: '700',
    },
});
`;
writeFileSync(p, head + newStyles + tail);
console.log('styles rewritten');
