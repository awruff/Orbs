#version 330 compatibility

#define FLAVOR MACCHIATO
#define BACKGROUND MANTLE
#define ACCENT ROSEWATER

#define LATTE 0
#define FRAPPE 1
#define MACCHIATO 2
#define MOCHA 3

#define CRUST 0
#define MANTLE 1
#define BASE 2

#define ROSEWATER 0
#define FLAMINGO 1
#define PINK 2
#define MAUVE 3
#define RED 4
#define MAROON 5
#define PEACH 6
#define YELLOW 7
#define GREEN 8
#define TEAL 9
#define SKY 10
#define SAPPHIRE 11
#define BLUE 12
#define LAVENDER 13

uniform vec2 iResolution;
uniform float iTime;
out vec4 fragColor;

const int BACKGROUNDS[12] = int[](
    0xdce0e8, 0xe6e9ef, 0xeff1f5,
    0x232634, 0x292c3c, 0x303446,
    0x181926, 0x1e2030, 0x24273a,
    0x11111b, 0x181825, 0x1e1e2e
);

const int ACCENTS[56] = int[](
    0xdc8a78, 0xdd7878, 0xea76cb, 0x8839ef, 0xd20f39, 0xe64553, 0xfe640b,
    0xdf8e1d, 0x40a02b, 0x179299, 0x04a5e5, 0x209fb5, 0x1e66f5, 0x7287fd,
    0xf2d5cf, 0xeebebe, 0xf4b8e4, 0xca9ee6, 0xe78284, 0xea999c, 0xef9f76,
    0xe5c890, 0xa6d189, 0x81c8be, 0x99d1db, 0x85c1dc, 0x8caaee, 0xbabbf1,
    0xf4dbd6, 0xf0c6c6, 0xf5bde6, 0xc6a0f6, 0xed8796, 0xee99a0, 0xf5a97f,
    0xeed49f, 0xa6da95, 0x8bd5ca, 0x91d7e3, 0x7dc4e4, 0x8aadf4, 0xb7bdf8,
    0xf5e0dc, 0xf2cdcd, 0xf5c2e7, 0xcba6f7, 0xf38ba8, 0xeba0ac, 0xfab387,
    0xf9e2af, 0xa6e3a1, 0x94e2d5, 0x89dceb, 0x74c7ec, 0x89b4fa, 0xb4befe
);

const int NEIGHBORS[14] = int[](
    PEACH, PINK, MAUVE, LAVENDER, PEACH, PINK, YELLOW,
    PEACH, TEAL, SKY, BLUE, BLUE, LAVENDER, MAUVE
);

struct Orb {
    vec2 position;
    float radius;
    float lightAngle;
};

const Orb ORBS[5] = Orb[](
    Orb(vec2( 0.78,  0.50), 0.36, 2.3),
    Orb(vec2(-0.86, -0.12), 0.25, 0.9),
    Orb(vec2( 0.24, -0.50), 0.31, 2.0),
    Orb(vec2(-0.40, -1.08), 0.34, 1.2),
    Orb(vec2( 0.86, -0.88), 0.20, 2.5)
);

vec3 linear(int hex) {
    vec3 c = vec3((hex >> 16) & 255, (hex >> 8) & 255, hex & 255) / 255.0;
    return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c));
}

vec3 srgb(vec3 c) {
    return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
}

void main() {
    float shortSide = min(iResolution.x, iResolution.y);
    vec2 extent = 0.5 * iResolution / shortSide;
    vec2 p = (gl_FragCoord.xy - 0.5 * iResolution) / shortSide;
    float scale = 2.0 * sqrt(extent.x * extent.y);
    float pixel = 1.0 / shortSide;

    vec3 background = linear(BACKGROUNDS[FLAVOR * 3 + BACKGROUND]);
    vec3 accent = linear(ACCENTS[FLAVOR * 14 + ACCENT]);
    vec3 neighbor = linear(ACCENTS[FLAVOR * 14 + NEIGHBORS[ACCENT]]);
    float shadowStrength = FLAVOR == LATTE ? 0.16 : 0.5;

    vec3 color = background;
    float coverage = 0.0;
    for (int i = 0; i < 5; i++) {
        float seed = float(i);
        Orb orb = ORBS[i];
        vec2 drift = 0.02 * vec2(sin(iTime * 0.11 + seed * 2.1), cos(iTime * 0.13 + seed * 1.7));
        vec2 centre = orb.position * extent + drift;
        float radius = orb.radius * scale;
        vec2 offset = p - centre;
        vec2 light = vec2(cos(orb.lightAngle), sin(orb.lightAngle));

        float lit = clamp(0.5 + 0.5 * dot(offset, light) / radius, 0.0, 1.0);
        float body = smoothstep(0.08, 1.0, lit);
        float distance = length(offset) - radius;

        float shadow = smoothstep(0.16 * scale, -0.04 * scale, distance) * smoothstep(0.1, 0.9, lit);
        color *= 1.0 - shadowStrength * shadow * coverage;

        vec3 tint = mix(neighbor, accent, smoothstep(0.35, 0.95, lit + 0.08 * sin(seed * 2.4)));
        float inside = smoothstep(pixel, -pixel, distance);
        float alpha = inside * smoothstep(0.0, 0.45, lit);
        color = mix(color, mix(background, tint, body), alpha);
        coverage = mix(coverage, 1.0, alpha * body);
    }

    float dither = (hash(gl_FragCoord.xy) - 0.5) / 255.0;
    fragColor = vec4(srgb(color) + dither, 1.0);
}
