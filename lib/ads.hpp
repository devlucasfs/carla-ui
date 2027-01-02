// What stops ads and trackers: the rules of Adblock Plus, as the ones of EasyList. Only what a browser can do without changing a
// page: it refuses an address, or hides a part. What it doesn't know is skipped, and not guessed.
#pragma once
#include <QtCore>

namespace ads {
enum Type : quint32 { SCRIPT = 1, IMAGE = 2, STYLE = 4, FRAME = 8, XHR = 16, MEDIA = 32, FONT = 64, OBJECT = 128, PING = 256, SOCKET = 512, OTHER = 1024, ALL = 2047 };

// A small list that is always there. The big ones come from the internet, when the app asks for them
inline const char* const OWN =
    "||doubleclick.net^\n||googlesyndication.com^\n||googleadservices.com^\n||google-analytics.com^\n||googletagservices.com^\n||adservice.google.com^\n||pagead2.googlesyndication.com^\n"
    "||amazon-adsystem.com^\n||adnxs.com^\n||adsrvr.org^\n||criteo.com^$third-party\n||criteo.net^\n||taboola.com^$third-party\n||outbrain.com^$third-party\n||rubiconproject.com^\n||pubmatic.com^$third-party\n"
    "||openx.net^\n||casalemedia.com^\n||indexww.com^\n||smartadserver.com^\n||adform.net^\n||advertising.com^\n||moatads.com^\n||scorecardresearch.com^\n||quantserve.com^\n||quantcount.com^\n"
    "||hotjar.com^$third-party\n||mouseflow.com^$third-party\n||fullstory.com^$third-party\n||popads.net^\n||popcash.net^\n||propellerads.com^\n||adsterra.com^\n||exoclick.com^\n||juicyads.com^\n||trafficjunky.net^\n"
    "||mgid.com^$third-party\n||revcontent.com^$third-party\n||zedo.com^\n||bidswitch.net^\n||contextweb.com^\n||sharethrough.com^$third-party\n||33across.com^\n||gumgum.com^$third-party\n||teads.tv^$third-party\n"
    "||yieldmo.com^\n||media.net^$third-party\n||lijit.com^\n||sovrn.com^$third-party\n||bluekai.com^\n||demdex.net^\n||everesttech.net^\n||krxd.net^\n||agkn.com^\n||rlcdn.com^\n||crwdcntrl.net^\n||tapad.com^\n"
    "||mathtag.com^\n||adroll.com^$third-party\n||serving-sys.com^\n||flashtalking.com^\n||innovid.com^$third-party\n||spotxchange.com^\n||spotx.tv^\n||tremorhub.com^\n||inmobi.com^$third-party\n||applovin.com^$third-party\n"
    "||connect.facebook.net^*/fbevents.js\n||facebook.com/tr^$third-party\n||analytics.tiktok.com^\n||ads.linkedin.com^\n||ads-twitter.com^\n||bat.bing.com^\n||clarity.ms^$third-party\n||mc.yandex.ru^$third-party\n"
    "||pixel.wp.com^\n||stats.g.doubleclick.net^\n||securepubads.g.doubleclick.net^\n||2mdn.net^\n||admaster.com.cn^\n||navdmp.com^\n||tailtarget.com^\n"
    "##ins.adsbygoogle\n##[id^=\"google_ads_\"]\n##[id^=\"div-gpt-ad\"]\n##iframe[src*=\"doubleclick.net\"]\n##[id^=\"taboola-\"]\n##.OUTBRAIN\n";

inline bool letter(char c) { return (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9'); }
inline bool same_site(QByteArrayView host, QByteArrayView site) { return !site.isEmpty() && (host == site || (host.endsWith(site) && host[host.size() - site.size() - 1] == '.')); }
// The part of a name that somebody buys: "a.b.com" is of "b.com", and "a.b.com.br" of "b.com.br"
inline QByteArray owner(const QByteArray& host) {
    const auto parts = host.split('.');
    if (parts.size() < 3 || letter(host.back()) == false || (host.back() >= '0' && host.back() <= '9')) return host;
    const auto& second = parts[parts.size() - 2];
    static const QSet<QByteArray> shared{ "com", "co", "org", "net", "gov", "edu", "ac", "or", "ne", "gob", "go" };
    const int take = parts.last().size() == 2 && shared.contains(second) ? 3 : 2;
    return parts.mid(parts.size() - take).join('.');
}

// There are more than a hundred thousand of them, so one is small, and the texts of all are in one place
struct Rule {
    quint32 text = 0, sites = 0;            // where they are in `texts`: what it looks for, with * and ^, and where it works, as "a.com|~b.com"
    quint32 many_sites = 0;
    quint16 size = 0, types = ALL;
    quint8 third = 0;                       // 1 only of another site, 2 only of its own
    bool host = false, start = false, end = false, lets = false;
};
struct Hide { quint32 hash, at; quint16 site, size; };      // "a.comselector"
struct Word { quint32 hash, rule; };

inline quint32 hash_of(QByteArrayView text) { quint32 h = 2166136261u; for (const char c : text) h = (h ^ uchar(c)) * 16777619u; return h; }

struct List {
    QByteArray texts;
    std::vector<Rule> rules;
    std::vector<Word> by_word;              // in the order of the hash. A rule is looked for by one of its words: an address has few
    std::vector<quint32> others;
    std::vector<Hide> hides;                // the same; without a site it is for all
    int count = 0;

    void add(const QByteArray& text) {
        for (qsizetype at = 0; at < text.size();) { auto end = text.indexOf('\n', at); if (end < 0) end = text.size(); one(text.mid(at, end - at).trimmed()); at = end + 1; }
        const auto order = [](const auto& a, const auto& b) { return a.hash < b.hash; };
        std::stable_sort(by_word.begin(), by_word.end(), order); std::stable_sort(hides.begin(), hides.end(), order);
        texts.squeeze(); rules.shrink_to_fit(); by_word.shrink_to_fit(); others.shrink_to_fit(); hides.shrink_to_fit();
    }
    void hide(const QByteArray& site, const QByteArray& what) {
        if (site.size() > 255 || what.size() > 4000) return;
        hides.push_back({ hash_of(site), quint32(texts.size()), quint16(site.size()), quint16(what.size()) });
        texts += site; texts += what; count++;
    }
    void one(const QByteArray& line) {
        if (line.size() < 3 || line.size() > 60000 || line[0] == '!' || line[0] == '[') return;
        if (const auto at = line.indexOf("##"); at >= 0) {
            const QByteArray what = line.mid(at + 2);
            if (what.isEmpty() || what.startsWith("+js") || what.startsWith("^") || what.contains(":-abp") || what.contains(":has-text") || what.contains('{') || what.contains('}')) return;
            if (at == 0) { hide("", what); return; }
            for (const auto& site : line.left(at).toLower().split(',')) if (!site.isEmpty() && site[0] != '~' && !site.contains('*')) hide(site, what);
            return;
        }
        if (line.contains("#@#") || line.contains("#?#") || line.contains("#$#") || line.contains("#%#")) return;
        Rule rule;
        QByteArray text = line, sites;
        if (text.startsWith("@@")) { rule.lets = true; text.remove(0, 2); }
        if (text.startsWith('/') && text.endsWith('/') && text.size() > 2 && text.contains('\\')) return;       // a regular expression
        if (const auto at = text.lastIndexOf('$'); at >= 0) {
            if (!options(rule, sites, text.mid(at + 1).toLower())) return;
            text.truncate(at);
        }
        text = text.toLower();
        if (text.startsWith("||")) { rule.host = true; text.remove(0, 2); }
        else if (text.startsWith('|')) { rule.start = true; text.remove(0, 1); }
        if (text.endsWith('|')) { rule.end = true; text.chop(1); }
        while (text.startsWith('*')) text.remove(0, 1);
        while (text.endsWith('*')) text.chop(1);
        if (text.isEmpty() && sites.isEmpty()) return;          // it would be for everything
        rule.text = quint32(texts.size()); rule.size = quint16(text.size()); texts += text;
        if (!sites.isEmpty()) { rule.sites = quint32(texts.size()); rule.many_sites = quint32(sites.size()); texts += sites; }
        const QByteArrayView word = best_word(rule, text);
        if (word.isEmpty()) others.push_back(quint32(rules.size())); else by_word.push_back({ hash_of(word), quint32(rules.size()) });
        rules.push_back(rule); count++;
    }
    QByteArrayView text_of(const Rule& rule) const { return { texts.constData() + rule.text, rule.size }; }
    // Not in one of its sites, or in one where it doesn't work
    bool is_away(const Rule& rule, QByteArrayView site) const {
        bool some = false, in = false;
        const QByteArrayView all(texts.constData() + rule.sites, rule.many_sites);
        for (qsizetype at = 0; at < all.size();) {
            auto end = all.indexOf('|', at); if (end < 0) end = all.size();
            const auto one = all.sliced(at, end - at); at = end + 1;
            if (one.startsWith('~')) { if (same_site(site, one.sliced(1))) return true; }
            else { some = true; in = in || same_site(site, one); }
        }
        return some && !in;
    }
    static bool options(Rule& rule, QByteArray& sites, const QByteArray& text) {
        static const QHash<QByteArray, quint32> kinds{ { "script", SCRIPT }, { "image", IMAGE }, { "stylesheet", STYLE }, { "css", STYLE }, { "subdocument", FRAME }, { "frame", FRAME }, { "xmlhttprequest", XHR }, { "xhr", XHR },
            { "media", MEDIA }, { "font", FONT }, { "object", OBJECT }, { "ping", PING }, { "websocket", SOCKET }, { "other", OTHER } };
        quint32 only = 0, without = 0;
        for (QByteArray one : text.split(',')) {
            const bool no = one.startsWith('~');
            if (no) one.remove(0, 1);
            if (const auto kind = kinds.constFind(one); kind != kinds.cend()) (no ? without : only) |= *kind;
            else if (one == "third-party" || one == "3p") rule.third = no ? 2 : 1;
            else if (one == "first-party" || one == "1p") rule.third = no ? 1 : 2;
            else if (one.startsWith("domain=")) sites = one.mid(7);
            else if (one == "all") {}
            else if (one != "important" && one != "match-case") return false;
        }
        rule.types = quint16((only ? only : quint32(ALL)) & ~without);
        return rule.types != 0;
    }
    // A word that is whole in the rule, so that it's also whole in the address
    static QByteArrayView best_word(const Rule& rule, const QByteArray& t) {
        QByteArrayView best;
        for (int i = 0; i < t.size();) {
            if (!letter(t[i])) { i++; continue; }
            int to = i;
            while (to < t.size() && letter(t[to])) to++;
            const bool left = i > 0 ? t[i - 1] != '*' : rule.host || rule.start, right = to < t.size() ? t[to] != '*' : rule.end;
            const QByteArrayView word = QByteArrayView(t).sliced(i, to - i);
            static const QSet<QByteArray> common{ "http", "https", "www", "com", "net", "org", "js", "html", "php" };
            if (left && right && word.size() > best.size() && word.size() > 1 && !common.contains(word.toByteArray())) best = word;
            i = to;
        }
        return best;
    }
    bool matches(const Rule& rule, QByteArrayView url, int host, int host_end) const {
        if (rule.start) return here(rule, url, 0);
        if (rule.host) {
            for (int i = host; i < host_end; i++) if ((i == host || url[i - 1] == '.') && here(rule, url, i)) return true;
            return false;
        }
        for (int i = 0; i < url.size(); i++) if (here(rule, url, i)) return true;
        return rule.size == 0;
    }
    bool here(const Rule& rule, QByteArrayView url, int at) const {
        const QByteArrayView t = text_of(rule);
        int i = 0, star = -1, from = 0;
        while (true) {
            if (i == t.size()) { if (!rule.end || at >= url.size()) return true; }
            else if (t[i] == '*') { star = ++i; from = at; continue; }
            else if (at < url.size()) {
                const char c = url[at];
                if (t[i] == '^' ? !letter(c) && c != '_' && c != '-' && c != '.' && c != '%' : t[i] == c) { i++; at++; continue; }
            } else if (t[i] == '^' && i + 1 == t.size()) return true;
            if (star < 0 || from >= url.size()) return false;
            i = star; at = ++from;
        }
    }
    // 1 it goes away, -1 somebody said that it can come, 0 nothing is known
    int asks(const QByteArray& url, const QByteArray& site, quint32 type) const {
        int host = int(url.indexOf("://")); host = host < 0 ? 0 : host + 3;
        int host_end = host;
        while (host_end < url.size() && url[host_end] != '/' && url[host_end] != '?' && url[host_end] != ':') host_end++;
        const bool third = owner(url.mid(host, host_end - host)) != owner(site);
        int said = 0;
        const auto look = [&](const Rule& rule) {
            if ((said == 1 && !rule.lets) || !(rule.types & type) || (rule.third && third != (rule.third == 1))) return false;
            if ((rule.many_sites && is_away(rule, site)) || !matches(rule, url, host, host_end)) return false;
            said = rule.lets ? -1 : 1;
            return rule.lets;
        };
        for (int i = 0; i < url.size();) {
            if (!letter(url[i])) { i++; continue; }
            int to = i;
            while (to < url.size() && letter(url[to])) to++;
            const quint32 hash = hash_of(QByteArrayView(url).sliced(i, to - i));
            for (auto one = std::lower_bound(by_word.begin(), by_word.end(), hash, [](const Word& a, quint32 b) { return a.hash < b; }); one != by_word.end() && one->hash == hash; ++one)
                if (look(rules[one->rule])) return -1;
            i = to;
        }
        for (const quint32 one : others) if (look(rules[one])) return -1;
        return said;
    }
    // Each one is a rule of its own: a browser forgets a whole rule when it doesn't know one of its selectors
    void css(const QByteArray& site, QByteArray& out) const {
        const auto put = [&](const QByteArray& name) {
            const quint32 hash = hash_of(name);
            for (auto one = std::lower_bound(hides.begin(), hides.end(), hash, [](const Hide& a, quint32 b) { return a.hash < b; }); one != hides.end() && one->hash == hash; ++one)
                if (QByteArrayView(texts.constData() + one->at, one->site) == name) { out.append(texts.constData() + one->at + one->site, one->size); out += "{display:none!important}\n"; }
        };
        put("");
        for (QByteArray part = site; !part.isEmpty();) { put(part); const auto dot = part.indexOf('.'); if (dot < 0) break; part.remove(0, dot + 1); }
    }
};
} // namespace ads
