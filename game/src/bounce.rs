//! Estimate the first diffuse reflection from a moving light by gathering a disc of ray hits.
use super::*;
pub const COUNT: usize = 9;
#[derive(Clone, Copy, Debug, Default, Data, PartialEq)]
pub struct Sample {
    pub centre: Vec3,
    pub normal: Vec3,
    pub intensity: Vec3,
}

pub fn sample(
    w: &mut World,
    light: Spot,
    eye: Vec3,
    rotation: Quat,
    sources: &[&dyn Source],
) -> [Sample; COUNT] {
    // A jacket light angled toward a point on the viewing axis 3.2 m ahead.
    // Keep the reflected samples aligned with the direct and fog passes.
    let eye = eye + rotation.rotate(Vec3::new(0.059, -0.111, -0.065));
    let rotation = rotation
        * Quat::from_axis_angle(Vec3::Y, 0.01882)
        * Quat::from_axis_angle(Vec3::X, 0.03538);
    let axis = rotation.rotate(-Vec3::Z);
    let rays = std::array::from_fn::<_, COUNT, _>(|i| {
        let radius = if i == 0 {
            0.
        } else if i <= 4 {
            0.164
        } else {
            0.298
        };
        let (s, c) = math::sin_cos(
            i as f32 * core::f32::consts::FRAC_PI_2
                + if i > 4 {
                    core::f32::consts::FRAC_PI_4
                } else {
                    0.
                },
        );
        Ray {
            origin: eye,
            direction: rotation.rotate(Vec3::new(c * radius, s * radius, -1.).normalize_or_zero()),
            max: 15.,
            filter: Filter::ALL,
        }
    });
    let mut hits = [None; COUNT];
    collide::among(w, sources).raycast_each(&rays, &mut hits);
    hits.map(|hit| {
        let Some(hit) = hit else {
            return Sample::default();
        };
        let Surface(a) = *w.require::<Surface>(hit.entity);
        let le = light.illuminance(hit.point - eye, axis, hit.normal);
        // Project each angular sample onto its footprint, then apply the Lambertian 1/pi.
        let area = (0.052 * hit.distance * hit.distance).min(4.);
        let intensity = Vec3::new(a.x * le[0], a.y * le[1], a.z * le[2])
            * (area * core::f32::consts::FRAC_1_PI);
        Sample {
            centre: hit.point + hit.normal * 0.055,
            normal: hit.normal,
            intensity,
        }
    })
}
