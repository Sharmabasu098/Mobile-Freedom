package in.mobilefreedom.toolkit;

import static org.junit.Assert.assertEquals;

import org.junit.Test;

public final class ProjectIdentityTest {
    @Test
    public void namespaceMatchesLockedIdentity() {
        assertEquals("in.mobilefreedom.toolkit", ProjectIdentity.NAMESPACE);
    }

    @Test
    public void applicationIdMatchesLockedIdentity() {
        assertEquals("in.mobilefreedom.toolkit", ProjectIdentity.APPLICATION_ID);
    }
}
