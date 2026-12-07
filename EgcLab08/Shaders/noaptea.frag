#version 330 core

in vec3 vWorldPos;
in vec3 vWorldNormal;
in vec3 vBase;

out vec4 FragColor;

uniform vec3 uSpecularColor;
uniform float uShininess;
uniform float uAmbientStrength;
uniform vec3 uEmissiveColor;
uniform int uUnlit; 

uniform vec3 uViewPos;

uniform vec3 uMoonDir;
uniform vec3 uMoonColor;
uniform float uMoonIntensity;

uniform vec3 uLampPos[4];
uniform vec3 uLampColor;
uniform float uLampIntensity[4];
uniform float uLampPower;

uniform vec3 uSpotPos;
uniform vec3 uSpotDir;
uniform vec3 uSpotColor;
uniform float uSpotIntensity;
uniform float uFlashlightAngle;

vec3 shade(vec3 N, vec3 V, vec3 L, vec3 light)
{
    float diff = max(dot(N, L), 0.0);
    vec3 H = normalize(L + V);
    float spec = (diff > 0.0) ? pow(max(dot(N, H), 0.0), uShininess) : 0.0;

    vec3 diffuse = diff * vBase * light;
    vec3 specular = spec * uSpecularColor * light;
    return diffuse + specular;
}

void main()
{
    if (uUnlit == 1)
    {
        FragColor = vec4(uEmissiveColor, 1.0);
        return;
    }

    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(uViewPos - vWorldPos);

    vec3 result = uAmbientStrength * uMoonColor * vBase;

    vec3 L_moon = normalize(-uMoonDir);
    result += shade(N, V, L_moon, uMoonColor * uMoonIntensity);

    for (int i = 0; i < 4; i++)
    {
        float intensity = uLampIntensity[i] * uLampPower;
        if (intensity > 0.001)
        {
            vec3 toLamp = uLampPos[i] - vWorldPos;
            float dist = max(length(toLamp), 0.0001);
            vec3 L_lamp = toLamp / dist;

            float attenuation = 1.0 / (1.0 + 0.14 * dist + 0.07 * dist * dist);
            vec3 lampLight = uLampColor * intensity * attenuation;

            result += shade(N, V, L_lamp, lampLight);
        }
    }

    if (uSpotIntensity > 0.001)
    {
        vec3 toSpot = uSpotPos - vWorldPos;
        float distSpot = max(length(toSpot), 0.0001);
        vec3 L_spot = toSpot / distSpot;

        float outerCos = cos(radians(uFlashlightAngle));
        float innerCos = cos(radians(uFlashlightAngle * 0.72));
        float theta = dot(-L_spot, normalize(uSpotDir));
        float spotFactor = smoothstep(outerCos, innerCos, theta);
        float spotAtten = 1.0 / (1.0 + 0.04 * distSpot + 0.012 * distSpot * distSpot);

        vec3 spotLight = uSpotColor * uSpotIntensity * spotFactor * spotAtten;
        result += shade(N, V, L_spot, spotLight);
    }

    result += uEmissiveColor;

    FragColor = vec4(result, 1.0);
}