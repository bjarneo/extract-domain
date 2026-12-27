import assert from 'assert';
import { test } from 'bun:test';
import extractDomain from '../index.ts';
// import extractDomain from '../dist/extract-domain.module.js';

const urls = [
    'https://www.npmjs.com/package/extract-domain',
    'http://www.example.com:80/path/to/myfile.html?key1=value1&key2=value2#SomewhereInTheDocument',
    'https://npmjs.com/package/extract-domain',
    'http://example.com:80/path/to/myfile.html?key1=value1&key2=value2#SomewhereInTheDocument',
    'http://www.so.many.sub.domains.example.com:80/path/to/myfile.html?key1=value1&key2=value2#SomewhereInTheDocument',
    'http://user:password@example.com:80/path/to/myfile.html?key1=value1&key2=value2#SomewhereInTheDocument',
    'ftp://example.org/resource.txt',
    'http://www.npmjs.com',
    'http://www.npmjs.com?query=test',
    'http://www.npmjs.com#fragment',
    'this.is.my@email.com',
    'test@something.com',
    'http://www.example.co.uk/',
];

const expected = [
    'npmjs.com',
    'example.com',
    'npmjs.com',
    'example.org',
    'email.com',
    'something.com',
    'co.uk',
];

test('should return the domain if it already has been extracted', () => {
    assert.strictEqual(extractDomain('example.com'), 'example.com');
});

test('should extract given domain from url', () => {
    assert.strictEqual(extractDomain(urls[0]), expected[0]);
    assert.strictEqual(extractDomain(urls[1]), expected[1]);
    assert.strictEqual(extractDomain(urls[7]), expected[0]);
    assert.strictEqual(extractDomain(urls[8]), expected[0]);
    assert.strictEqual(extractDomain(urls[10]), expected[4]);
    assert.strictEqual(extractDomain(urls[12]), expected[6]);
});

test('should extract given domain from an array of urls', () => {
    const domains = extractDomain(urls);

    domains.map((domain) => assert(expected.indexOf(domain) > -1));
});

test('should return empty string if it is not a url', () => {
    assert.strictEqual(extractDomain('/i.am/just.astring//7test'), '');
});

test('should throw syntax error exception if the argument is not string nor array', () => {
    try {
        extractDomain({});
    } catch (e) {
        assert.strictEqual(e.name, 'TypeError');

        assert.strictEqual(
            e.message,
            'The given URL is not a string. Please verify your string|array.'
        );
    }
});

test('should throw syntax error exception if the array value is not a string', () => {
    try {
        extractDomain([['wow']]);
    } catch (e) {
        assert.strictEqual(e.name, 'TypeError');

        assert.strictEqual(
            e.message,
            'The given URL is not a string. Please verify your string|array.'
        );
    }
});

test('should support tld if options flag is used', async () => {
    assert.strictEqual(
        await extractDomain(
            'http://www.so.many.sub.domains.example.co.uk:80/path/to/myfile.html?key1=value1&key2=value2#SomewhereInTheDocument',
            { tld: true }
        ),
        'example.co.uk'
    );

    assert.strictEqual(
        await extractDomain(
            'http://user:password@www.so.many.sub.domains.example.co.uk:80/path/to/myfile.html?key1=value1&key2=value2#SomewhereInTheDocument',
            { tld: true }
        ),
        'example.co.uk'
    );

    assert.strictEqual(
        await extractDomain(
            'http://user:password@www.so.many.sub.domains.example.com:80/path/to/myfile.html?key1=value1&key2=value2#SomewhereInTheDocument',
            { tld: true }
        ),
        'example.com'
    );

    assert.strictEqual(await extractDomain('https://example.com', { tld: true }), 'example.com');
});

test('should not support tld if options flag is used with false value', () => {
    assert.strictEqual(
        extractDomain(
            'http://www.so.many.sub.domains.example.co.uk:80/path/to/myfile.html?key1=value1&key2=value2#SomewhereInTheDocument',
            { tld: false }
        ),
        'co.uk'
    );

    assert.strictEqual(
        extractDomain(
            'http://user:password@www.so.many.sub.domains.example.co.uk:80/path/to/myfile.html?key1=value1&key2=value2#SomewhereInTheDocument',
            { tld: false }
        ),
        'co.uk'
    );

    assert.strictEqual(
        extractDomain(
            'http://user:password@www.so.many.sub.domains.example.com:80/path/to/myfile.html?key1=value1&key2=value2#SomewhereInTheDocument',
            { tld: false }
        ),
        'example.com'
    );

    assert.strictEqual(extractDomain('https://example.com', { tld: false }), 'example.com');
});

// Each URL goes to evil.com, so no answer can be example.com
const disguised = [
    'http://example.com:80@evil.com/',
    'https://example.com:pass@evil.com/',
    'https://user@example.com:80@evil.com/',
    'https://evil.com\\@example.com/',
    'https://evil.com\\.example.com/',
    'HTTPS://evil.com\\@example.com/',
    ' https://evil.com\\@example.com/',
    'ht\ttps://evil.com\\@example.com/',
    'https:\\\\evil.com\\@example.com/',
    'https:evil.com/@example.com',
    'https:/evil.com/@example.com',
    'https:///evil.com/@example.com',
    '//evil.com\\@example.com/',
    '/\\evil.com/www.example.com',
    'https://evil.com?@example.com/',
    'https://evil.com#@example.com/',
];

test('should return the host the URL goes to, and not a domain in the user info or path', async () => {
    for (const url of disguised) {
        // Not an https base, because `https:evil.com` is a relative path there
        assert.strictEqual(new URL(url, 'ws://base.test').hostname, 'evil.com', url);
        assert.strictEqual(extractDomain(url), 'evil.com', url);
        assert.strictEqual(await extractDomain(url, { tld: true }), 'evil.com', url);
    }

    assert.strictEqual(extractDomain('example.com:80@evil.com'), 'evil.com');
    assert.strictEqual(
        await extractDomain('https://sub.example.com:80@evil.co.uk/', { tld: true }),
        'evil.co.uk'
    );
});

test('should not look for a domain in the path if the host has no dot', async () => {
    const hosts = {
        'http://localhost/www.example.com': 'localhost',
        'http://localhost:8080/www.example.com': 'localhost',
        // 127.0.0.1 as one number
        'http://2130706433/www.example.com': '2130706433',
        'http://[::1]:80/www.example.com': '[::1]',
        '2130706433://example.com': '2130706433',
        'file:///home/www.example.com': '',
    };

    for (const url of Object.keys(hosts)) {
        assert.strictEqual(extractDomain(url), hosts[url], url);
        assert.strictEqual(await extractDomain(url, { tld: true }), null, url);
    }
});

test('should not take the scheme from a host', () => {
    assert.strictEqual(extractDomain('evil.com://example.com'), 'evil.com');
    assert.strictEqual(extractDomain('jdbc:postgresql://db.example.com:5432/x'), 'example.com');
    assert.strictEqual(extractDomain('sip:www.example.com'), 'example.com');
    assert.strictEqual(extractDomain('mailto:me@example.com'), 'example.com');
});

test('should support domains without a scheme', () => {
    assert.strictEqual(extractDomain('mother.com/q/s'), 'mother.com');
    assert.strictEqual(extractDomain('www.example.com:80'), 'example.com');
    assert.strictEqual(extractDomain('example.com?query=a.b'), 'example.com');
    assert.strictEqual(extractDomain('//www.example.com/a.b'), 'example.com');
    assert.strictEqual(extractDomain('localhost'), 'localhost');
});

test('should support a trailing dot', async () => {
    assert.strictEqual(extractDomain('https://www.example.com./'), 'example.com');
    assert.strictEqual(extractDomain('https://example.com.:80/'), 'example.com');
    assert.strictEqual(extractDomain('https://example.com../'), '');
    assert.strictEqual(
        await extractDomain('https://www.example.co.uk./', { tld: true }),
        'example.co.uk'
    );
});

test('should throw if a value of the array is not a string', () => {
    assert.throws(() => extractDomain(['https://example.com', ['wow']]), TypeError);
    assert.throws(() => extractDomain([null], { tld: true }), TypeError);
});

test('should follow the rules of the Public Suffix List', async () => {
    // From https://github.com/publicsuffix/list/blob/main/tests/tests.txt
    const domains = {
        com: null,
        'WwW.example.COM': 'example.com',
        'a.b.example.example': 'example.example',
        'b.c.mm': 'b.c.mm',
        'c.mm': null,
        'a.b.c.mm': 'b.c.mm',
        'www.ck': 'www.ck',
        'www.www.ck': 'www.ck',
        'test.ck': null,
        'a.b.test.ck': 'b.test.ck',
        'c.kobe.jp': null,
        'a.b.c.kobe.jp': 'b.c.kobe.jp',
        'www.city.kobe.jp': 'city.kobe.jp',
        'www.食狮.公司.cn': '食狮.公司.cn',
        'www.xn--85x722f.xn--55qx5d.cn': 'xn--85x722f.xn--55qx5d.cn',
        'user.github.io': 'user.github.io',
        // `eu-central-2.sagemaker.aws` has rules below it, but is not a rule
        'a.b.studio.eu-central-2.sagemaker.aws': 'b.studio.eu-central-2.sagemaker.aws',
        'exa mple.com': null,
        'printer.local': null,
    };

    for (const host of Object.keys(domains)) {
        assert.strictEqual(await extractDomain(host, { tld: true }), domains[host], host);
    }
});

test('should return an array of promises if the tld option is used with an array', async () => {
    const promises = extractDomain(['https://www.example.co.uk', 'https://github.com'], {
        tld: true,
    });

    assert(promises.every((promise) => promise instanceof Promise));
    assert.deepStrictEqual(await Promise.all(promises), ['example.co.uk', 'github.com']);
});
