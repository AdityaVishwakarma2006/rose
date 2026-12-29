
attribute vec3 aStart;
attribute vec4 aSeed;
attribute float aSize;
attribute vec3 aColor;

uniform float uTime;
uniform float uPhase;
uniform float uPixelRatio;

varying vec3 vColor;
varying float vAlpha;

void main() {

    float delay = aSeed.x * 2.2;

    float arrive = smoothstep(
        2.5 + delay,
        12.0 + delay,
        uPhase
    );

    float appear = smoothstep(
        aSeed.y * 2.4,
        2.8 + aSeed.y * 1.4,
        uPhase
    );

    vec3 p = mix(aStart, position, arrive);

    // Curved convergence trajectories.

    float arc = sin(arrive * 3.14159265);
    float settled = smoothstep(0.82, 1.0, arrive);

    float angle =
        arrive * 5.0 +
        aSeed.z * 6.2831853;

    p.xy += vec2(
        cos(angle),
        sin(angle)
    ) * arc * (0.45 + aSeed.w * 1.2);

    // Movement disappears once the rose settles.
    // This preserves the precision of petal edges.

    float drift = (1.0 - arrive) * 0.045;

    p += vec3(
        sin(uTime * .65 + aSeed.x * 30.0),
        cos(uTime * .54 + aSeed.y * 24.0),
        sin(uTime * .45 + aSeed.z * 19.0)
    ) * drift;

    vec4 mv = modelViewMatrix * vec4(p, 1.0);

    gl_Position = projectionMatrix * mv;

    gl_PointSize = clamp(
        aSize * uPixelRatio *
        (9.0 / max(0.1, -mv.z)) *
        mix(1.0, 2.0, settled),
        1.0,
        7.0
    );

    vColor = aColor;

    vAlpha = appear * (
        .68 +
        .24 * aSeed.w +
        .06 * sin(
            uTime * 1.4 + aSeed.z * 32.0
        )
    );
    vAlpha = mix(vAlpha, appear, settled);
}
