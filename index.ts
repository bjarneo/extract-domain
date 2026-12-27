function throwTypeError(): never {
    throw new TypeError('The given URL is not a string. Please verify your string|array.');
}

type Url = string;
type Urls = string | Array<string>;
type ReturnUrls = Array<Url> | Array<Promise<Url>>;
type ReturnUrl = Url | Promise<Url | null>;

/**
 * Options to extract domain.
 */
type GetDomainOptions = {
    tld?: boolean;
};

const TAB = 9;
const LINE_FEED = 10;
const CARRIAGE_RETURN = 13;
const SPACE = 32;
const HASH = 35;
const DASH = 45;
const DOT = 46;
const SLASH = 47;
const COLON = 58;
const QUESTION_MARK = 63;
const AT = 64;
const OPENING_BRACKET = 91;
const BACKSLASH = 92;
const UNDERSCORE = 95;

// Where the last findHost() call found the host and its last two dots. The dots are -1 if the host
// does not have them. This is not a return value, because an object for each URL is slow.
let hostStart: number = 0;
let hostEnd: number = 0;
let lastDot: number = -1;
let secondLastDot: number = -1;

function isSlash(code: number): boolean {
    return code === SLASH || code === BACKSLASH;
}

// URL parsers drop these characters wherever they are in the URL.
function isIgnored(code: number): boolean {
    return code === TAB || code === LINE_FEED || code === CARRIAGE_RETURN;
}

function removeIgnored(url: Url): Url {
    return url.replace(/[\t\n\r]/g, '');
}

function startsWithHttp(url: Url, i: number): boolean {
    // `| 32` makes a letter lower case
    return (
        (url.charCodeAt(i) | 32) === 104 &&
        (url.charCodeAt(i + 1) | 32) === 116 &&
        (url.charCodeAt(i + 2) | 32) === 116 &&
        (url.charCodeAt(i + 3) | 32) === 112
    );
}

/**
 * Finds the host that a browser, `fetch` or `new URL()` would connect to: what follows the last `@`
 * of the authority, without the port.
 *
 * It reads each character once, because that is what most of the time goes to.
 *
 * @param {Url} url
 * @returns {boolean} Returns false if the URL has characters that must be removed first
 */
function findHost(url: Url): boolean {
    const len: number = url.length;
    let i: number = 0;

    while (i < len && url.charCodeAt(i) <= SPACE) {
        i++;
    }

    let start: number = i;
    let end: number = -1;
    let schemeStart: number = i;
    let backslashIsSlash: boolean = true;
    let inAuthority: boolean = url.charCodeAt(i) === OPENING_BRACKET;
    let dot: number = -1;
    let dotBefore: number = -1;

    if (isSlash(url.charCodeAt(i))) {
        if (isIgnored(url.charCodeAt(i + 1))) {
            return false;
        }

        // `//example.com` is a URL without its scheme, `/example.com` is a path
        if (isSlash(url.charCodeAt(i + 1))) {
            while (isSlash(url.charCodeAt(i))) {
                i++;
            }
        } else {
            i = len;
        }

        start = i;
        inAuthority = true;
    }

    // Where the scheme ends if it is `http` or `https`. The loop can skip the letters.
    let httpEnd: number = -1;

    if (!inAuthority && startsWithHttp(url, i)) {
        i += 4;
        httpEnd = (url.charCodeAt(i) | 32) === 115 ? i + 1 : i;
    }

    for (; i < len; i++) {
        const code: number = url.charCodeAt(i);

        if (code > AT) {
            if (code === BACKSLASH && backslashIsSlash) {
                break;
            }
        } else if (code === DOT) {
            // A dot after the port, or in a password, is not a part of the host
            if (end === -1) {
                dotBefore = dot;
                dot = i;
            }
        } else if (code === SLASH || code === QUESTION_MARK || code === HASH) {
            break;
        } else if (code === AT) {
            // All before it was user info, also if it looked like a host and a port
            start = i + 1;
            end = dot = dotBefore = -1;
            inAuthority = true;
        } else if (code === COLON) {
            if (!inAuthority) {
                const next: number = url.charCodeAt(i + 1);
                const scheme: string = i === httpEnd ? 'http' : url.slice(schemeStart, i);
                const isWeb: boolean = i === httpEnd || /^(https?|wss?|ftp)$/i.test(scheme);

                if (isSlash(next) && isIgnored(url.charCodeAt(i + 2))) {
                    return false;
                }

                // `evil.com://` is not a scheme here. It is a host as soon as someone adds `https://`.
                if (
                    isWeb ||
                    (isSlash(next) &&
                        isSlash(url.charCodeAt(i + 2)) &&
                        /^[a-z][a-z0-9+-]*$/i.test(scheme))
                ) {
                    // Web schemes accept any number of slashes, others need two
                    if (isWeb) {
                        while (isSlash(url.charCodeAt(i + 1))) {
                            i++;
                        }
                    } else {
                        i += 2;
                        backslashIsSlash = /^file$/i.test(scheme);
                    }

                    start = i + 1;
                    end = dot = dotBefore = -1;
                    inAuthority = true;

                    continue;
                }

                // `host:port`, `user:password@host` or the first scheme in `jdbc:mysql://host`
                schemeStart = i + 1;

                // No port starts with a letter, so this is a scheme without slashes: `sip:host`
                if (end === -1 && dot === -1 && next > AT && next !== BACKSLASH) {
                    start = schemeStart;

                    continue;
                }
            }

            if (end === -1) {
                end = i;
            }
        } else if (isIgnored(code)) {
            return false;
        }
    }

    if (url.charCodeAt(start) === OPENING_BRACKET) {
        // An IPv6 address. Its colons do not start a port, and it has no labels.
        const closing: number = url.indexOf(']', start);

        end = closing === -1 || closing > i ? i : closing + 1;
        dot = dotBefore = -1;
    } else if (end === -1) {
        end = i;
    }

    while (end > start && url.charCodeAt(end - 1) <= SPACE) {
        end--;
    }

    // `example.com.` is the fully qualified form of `example.com`
    if (dot !== -1 && dot === end - 1) {
        end = dot;
        dot = dotBefore;
        dotBefore = dot > start ? url.lastIndexOf('.', dot - 1) : -1;

        if (dotBefore < start) {
            dotBefore = -1;
        }
    }

    hostStart = start;
    hostEnd = end;
    lastDot = dot;
    secondLastDot = dotBefore;

    return true;
}

/**
 * @param {Url} url
 * @returns {Url} Returns the last two labels of the host
 */
function getDomainFromUrl(url: Url): Url {
    if (!findHost(url)) {
        return getDomainFromUrl(removeIgnored(url));
    }

    const start: number = secondLastDot === -1 ? hostStart : secondLastDot + 1;

    // One of the two labels is empty
    if (lastDot !== -1 && (lastDot === start || lastDot === hostEnd - 1)) {
        return '';
    }

    return url.slice(start, hostEnd);
}

// What the Public Suffix List says about a suffix. PARENT is a suffix with rules below it.
const RULE = 1;
const PARENT = 2;
const WILDCARD = 4;
const EXCEPTION = 8;

type Suffixes = Map<string, number>;

let suffixes: Suffixes | undefined;
let loading: Promise<Suffixes> | undefined;

function parseSuffixes(list: string): Suffixes {
    const parsed: Suffixes = new Map();
    const add = (suffix: string, flag: number) =>
        parsed.set(suffix, (parsed.get(suffix) || 0) | flag);

    list.split('\n').forEach((line) => {
        const [parent, ...labels] = line.split(' ');
        const end: string = parent && '.' + parent;

        // The levels above need it too: `a.b.com` can have a rule while `b.com` has none
        for (
            let suffix = parent;
            suffix && !((parsed.get(suffix) || 0) & PARENT);
            suffix = suffix.slice(suffix.indexOf('.') + 1)
        ) {
            add(suffix, PARENT);
        }

        labels.forEach((label) => {
            if (label === '*') {
                add(parent, WILDCARD);
            } else if (label[0] === '!') {
                add(label.slice(1) + end, EXCEPTION);
            } else {
                add(label + end, RULE);
            }
        });
    });

    return parsed;
}

/**
 * The list is a file of its own, so that only those who use the `tld` option load it.
 */
function loadSuffixes(): Promise<Suffixes> {
    if (!loading) {
        loading = import('./public-suffix-list.js').then(
            (list) => (suffixes = parseSuffixes(list.default)),
            (error) => {
                // The next call can try again
                loading = undefined;

                throw error;
            }
        );
    }

    return loading;
}

/**
 * @param {string} host
 * @returns {string | null} Returns the host in lower case, or null if it is not a domain name
 */
function normalizeHost(host: string): string | null {
    let labelStart: number = 0;
    let hasUpperCase: boolean = false;

    for (let i = 0; i <= host.length; i++) {
        const code: number = i === host.length ? DOT : host.charCodeAt(i);

        if (code === DOT) {
            if (
                i === labelStart ||
                i - labelStart > 63 ||
                host.charCodeAt(labelStart) === DASH ||
                host.charCodeAt(i - 1) === DASH
            ) {
                return null;
            }

            labelStart = i + 1;
        } else if (code > 127) {
            // The dots of East Asian scripts, which URL parsers read as `.`
            if (code === 0x3002 || code === 0xff0e || code === 0xff61) {
                return normalizeHost(host.replace(/[\u3002\uff0e\uff61]/g, '.'));
            }

            hasUpperCase = true;
        } else if (code >= 65 && code <= 90) {
            hasUpperCase = true;
        } else if (
            !(code >= 97 && code <= 122) &&
            !(code >= 48 && code <= 57) &&
            code !== DASH &&
            code !== UNDERSCORE
        ) {
            return null;
        }
    }

    return hasUpperCase ? host.toLowerCase() : host;
}

/**
 * Implements https://github.com/publicsuffix/list/wiki/Format#formal-algorithm
 *
 * @param {Url} url
 * @param {Suffixes} rules
 * @returns {Url | null} Returns the public suffix of the host and the label before it
 */
function getRegistrableDomain(url: Url, rules: Suffixes): Url | null {
    if (!findHost(url)) {
        return getRegistrableDomain(removeIgnored(url), rules);
    }

    const host: string | null = normalizeHost(url.slice(hostStart, hostEnd));

    if (host === null) {
        return null;
    }

    // Without a rule, the last label is the public suffix
    let suffixStart: number = host.lastIndexOf('.') + 1;
    let start: number = suffixStart;

    // `.local` is for the local network. Nobody can register a domain there.
    if (host.slice(start) === 'local') {
        return null;
    }

    while (true) {
        const flags: number = rules.get(host.slice(start)) || 0;

        if (flags & EXCEPTION) {
            return host.slice(start);
        }

        if (flags & RULE) {
            suffixStart = start;
        }

        if (start === 0 || !(flags & PARENT)) {
            break;
        }

        start = host.lastIndexOf('.', start - 2) + 1;

        if (flags & WILDCARD) {
            suffixStart = start;
        }
    }

    // The host is a public suffix itself
    if (suffixStart === 0) {
        return null;
    }

    return host.slice(host.lastIndexOf('.', suffixStart - 2) + 1);
}

function getDomain(url: Url, opts: GetDomainOptions): ReturnUrl {
    if (typeof url !== 'string') {
        throwTypeError();
    }

    if (!opts.tld) {
        return getDomainFromUrl(url);
    }

    return suffixes
        ? Promise.resolve(getRegistrableDomain(url, suffixes))
        : loadSuffixes().then((rules) => getRegistrableDomain(url, rules));
}

/**
 * @param {Urls} urls ["https://www.google.com", "https://www.github.com"] or "https://www.google.com"
 * @param {GetDomainOptions} opts `{ tld: true }` permit to get Top Level Domain like `*.co.uk`
 * @returns {Urls | Promise<Urls>} Return URLs or a promise of URLs if the `tld` option is being used
 */
export default function extractDomain(
    urls: Urls,
    opts: GetDomainOptions = {}
): ReturnUrl | ReturnUrls | null {
    if (typeof urls === 'string') {
        return getDomain(urls, opts);
    } else if (Array.isArray(urls)) {
        // lazy type checking (^o^)
        const extractedUrls: any = [];
        const len: number = urls.length;
        let i: number = 0;

        for (; i < len; i++) {
            extractedUrls.push(getDomain(urls[i], opts));
        }

        return extractedUrls;
    } else {
        throwTypeError();
    }
}
