import com.android.apksig.ApkSigner;
import java.io.File;
import java.io.FileInputStream;
import java.security.KeyStore;
import java.security.PrivateKey;
import java.security.cert.X509Certificate;
import java.util.Arrays;
import java.util.Collections;

/** java Sign in.apk out.apk keys.p12, with the password in CARLA_KEY_PASSWORD. It also checks what it made. */
public class Sign {
    public static void main(String[] a) throws Exception {
        char[] password = System.getenv("CARLA_KEY_PASSWORD").toCharArray();
        KeyStore keys = KeyStore.getInstance("PKCS12");
        try (FileInputStream in = new FileInputStream(a[2])) { keys.load(in, password); }
        String name = keys.aliases().nextElement();
        ApkSigner.SignerConfig who = new ApkSigner.SignerConfig.Builder("carla", (PrivateKey) keys.getKey(name, password),
            Collections.singletonList((X509Certificate) keys.getCertificate(name))).build();
        new ApkSigner.Builder(Arrays.asList(who)).setInputApk(new File(a[0])).setOutputApk(new File(a[1])).setAlignFileSize(true).build().sign();
        com.android.apksig.ApkVerifier.Result r = new com.android.apksig.ApkVerifier.Builder(new File(a[1])).build().verify();
        if (!r.isVerified()) throw new Exception("the signature isn't right: " + r.getErrors());
    }
}
