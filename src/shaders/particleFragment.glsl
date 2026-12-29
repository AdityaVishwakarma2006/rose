
varying vec3 vColor;
varying float vAlpha;

void main() {

    vec2 uv = gl_PointCoord - vec2(0.5);

    float d = length(uv);

    if (d > 0.5) discard;

    float core =
        1.0 - smoothstep(
            0.02, 0.28, d
        );

    float halo =
        1.0 - smoothstep(
            0.10, 0.50, d
        );

    float alpha =
        (core * 0.95 + halo * 0.32)
        * vAlpha;

    vec3 color = vColor;

    gl_FragColor = vec4(
        color,
        clamp(alpha, 0.0, 1.0)
    );

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
}
